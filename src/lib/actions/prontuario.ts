"use server";

import { revalidatePath } from "next/cache";
import { and, count, eq, inArray } from "drizzle-orm";
import { randomUUID } from "node:crypto";

import { db } from "@/db";
import {
  agendamentos,
  pacientes,
  prontuarioAnexos,
  prontuarioAnotacaoVersoes,
  prontuarioAnotacoes,
  prontuarioDocumentos,
} from "@/db/schema";
import { campo, erro, ok, opcional } from "@/lib/actions/helpers";
import type { EstadoAcao } from "@/components/ui/form-dialog";
import { autorizarAcao, type Sessao } from "@/lib/auth/server";
import { anexoPorId, anexoRemovivel, podeVerProntuarioPaciente } from "@/lib/data/prontuario";
import { removerArquivo, salvarArquivo, validarArquivo } from "@/lib/anexos/storage";

const JANELA_EDICAO_MS = 24 * 60 * 60 * 1000; // 24 horas — spec §2

type ConteudoAnotacao = { queixa: string; observacao: string; conduta: string };

function lerConteudo(formData: FormData): ConteudoAnotacao | null {
  const queixa = campo(formData, "queixa").slice(0, 2000);
  const observacao = campo(formData, "observacao").slice(0, 5000);
  const conduta = campo(formData, "conduta").slice(0, 5000);
  if (!queixa && !observacao && !conduta) return null;
  return { queixa, observacao, conduta };
}

function revalidar(pacienteId: string, consultaId: string | null) {
  revalidatePath(`/pacientes/${pacienteId}`);
  if (consultaId) revalidatePath(`/atendimento/${consultaId}`);
  revalidatePath("/inicio");
  revalidatePath("/agenda");
}

/**
 * Registra uma anotação (por consulta ou avulsa). Se vinculada a consulta
 * agendada/confirmada do médico, marca a consulta como atendida no primeiro
 * salvamento — spec §5.1.
 */
export async function salvarAnotacao(
  _estado: EstadoAcao,
  formData: FormData,
): Promise<EstadoAcao> {
  const autorizacao = await autorizarAcao("prontuario.anotar");
  if (!autorizacao.ok) return erro(autorizacao.erro);
  const sessao = autorizacao.sessao;

  const pacienteId = campo(formData, "pacienteId");
  const consultaId = campo(formData, "consultaId") || null;
  const conteudo = lerConteudo(formData);

  if (!pacienteId) return erro("Paciente não identificado.");
  if (!conteudo) {
    return erro("Escreva a queixa, a observação ou a conduta antes de salvar.");
  }

  let unidadeId = sessao.unidadeId;

  if (consultaId) {
    if (!sessao.profissionalId) {
      return erro("Perfil sem profissional vinculado.");
    }
    const [consulta] = await db
      .select({
        id: agendamentos.id,
        status: agendamentos.status,
        pacienteId: agendamentos.pacienteId,
        unidadeId: agendamentos.unidadeId,
      })
      .from(agendamentos)
      .where(
        and(
          eq(agendamentos.id, consultaId),
          eq(agendamentos.redeId, sessao.redeId),
          eq(agendamentos.profissionalId, sessao.profissionalId),
        ),
      )
      .limit(1);
    if (!consulta) return erro("Esta consulta não está na sua agenda.");
    if (consulta.status === "cancelado" || consulta.status === "faltou") {
      return erro("Esta consulta foi cancelada e não pode receber anotação.");
    }
    if (consulta.pacienteId !== pacienteId) {
      return erro("Este paciente não pertence à consulta informada.");
    }
    unidadeId = consulta.unidadeId;
  }

  if (!unidadeId) {
    return erro("Não foi possível identificar a unidade do registro.");
  }
  if (!(await podeVerProntuarioPaciente(sessao, pacienteId))) {
    return erro("Este paciente não está no seu escopo.");
  }

  const agora = new Date();
  // Atômico: anotação + flip de status nascem juntos (spec §5.1).
  const resultado = await db.transaction(async (tx) => {
    await tx.insert(prontuarioAnotacoes).values({
      redeId: sessao.redeId,
      unidadeId,
      pacienteId,
      consultaId,
      autorId: sessao.id,
      queixa: conteudo.queixa,
      observacao: conteudo.observacao,
      conduta: conteudo.conduta,
      criadoEm: agora,
      atualizadoEm: agora,
      editavelAte: new Date(agora.getTime() + JANELA_EDICAO_MS),
    });

    if (consultaId) {
      await tx
        .update(agendamentos)
        .set({ status: "atendido" })
        .where(
          and(
            eq(agendamentos.id, consultaId),
            eq(agendamentos.profissionalId, sessao.profissionalId ?? ""),
            inArray(agendamentos.status, ["agendado", "confirmado"]),
          ),
        );
    }

    return ok("Anotação registrada no prontuário.");
  });

  revalidar(pacienteId, consultaId);
  return resultado;
}

/**
 * Edita uma anotação dentro da janela de 24h do autor. Grava snapshot do
 * conteúdo anterior em prontuario_anotacao_versoes e renova a janela — spec §2.
 */
export async function editarAnotacao(
  _estado: EstadoAcao,
  formData: FormData,
): Promise<EstadoAcao> {
  const autorizacao = await autorizarAcao("prontuario.anotar");
  if (!autorizacao.ok) return erro(autorizacao.erro);
  const sessao = autorizacao.sessao;

  const anotacaoId = campo(formData, "anotacaoId");
  const conteudo = lerConteudo(formData);

  if (!anotacaoId) return erro("Anotação não identificada.");
  if (!conteudo) {
    return erro("Escreva a queixa, a observação ou a conduta antes de salvar.");
  }

  // Atômico e serializado: `FOR UPDATE` trava a linha para edições
  // concorrentes (duas abas) — a numeração da versão nunca colide com a
  // constraint `unique (anotacao_id, versao)` e snapshot+update vão juntos.
  const resultado = await db.transaction(async (tx) => {
    const [anotacao] = await tx
      .select()
      .from(prontuarioAnotacoes)
      .where(
        and(
          eq(prontuarioAnotacoes.id, anotacaoId),
          eq(prontuarioAnotacoes.redeId, sessao.redeId),
        ),
      )
      .limit(1)
      .for("update");

    if (!anotacao) return erro("Anotação não encontrada.");
    if (anotacao.autorId !== sessao.id) {
      return erro("Só o autor pode editar a anotação.");
    }
    if (anotacao.editavelAte.getTime() <= Date.now()) {
      return erro(
        "A janela de 24 horas expirou. Registre uma nova anotação para corrigir.",
      );
    }

    const [contagem] = await tx
      .select({ total: count() })
      .from(prontuarioAnotacaoVersoes)
      .where(eq(prontuarioAnotacaoVersoes.anotacaoId, anotacaoId));

    await tx.insert(prontuarioAnotacaoVersoes).values({
      anotacaoId,
      versao: Number(contagem?.total ?? 0) + 1,
      queixa: anotacao.queixa,
      observacao: anotacao.observacao,
      conduta: anotacao.conduta,
      autorId: sessao.id,
      criadoEm: new Date(),
    });

    const agora = new Date();
    await tx
      .update(prontuarioAnotacoes)
      .set({
        queixa: conteudo.queixa,
        observacao: conteudo.observacao,
        conduta: conteudo.conduta,
        atualizadoEm: agora,
        editavelAte: new Date(agora.getTime() + JANELA_EDICAO_MS),
      })
      .where(eq(prontuarioAnotacoes.id, anotacaoId));

    revalidar(anotacao.pacienteId, anotacao.consultaId);
    return ok("Anotação atualizada; a versão anterior ficou no histórico.");
  });

  return resultado;
}

const MAX_ITENS_LISTA = 30;
const MAX_CARACTERES_ITEM = 120;

/**
 * Lê uma lista de itens repetidos do form (`formData.getAll`), aparando
 * vazios, espaços, duplicados e tamanho — spec §5.2 (listas simples).
 */
function lerLista(formData: FormData, chave: string): string[] {
  const itens = formData
    .getAll(chave)
    .filter((valor): valor is string => typeof valor === "string")
    .map((valor) => valor.trim().slice(0, MAX_CARACTERES_ITEM))
    .filter((valor) => valor.length > 0);
  return [...new Set(itens)].slice(0, MAX_ITENS_LISTA);
}

/**
 * Salva a ficha clínica (alergias/condições/medicações) — spec §5.2.
 * Escrita só do médico (`prontuario.ficha_editar`) dentro do escopo do
 * paciente; atualização em linha (não é prontuário auditável, é cadastro).
 */
export async function salvarFichaClinica(
  _estado: EstadoAcao,
  formData: FormData,
): Promise<EstadoAcao> {
  const autorizacao = await autorizarAcao("prontuario.ficha_editar");
  if (!autorizacao.ok) return erro(autorizacao.erro);
  const sessao = autorizacao.sessao;

  const pacienteId = campo(formData, "pacienteId");
  if (!pacienteId) return erro("Paciente não identificado.");
  if (!(await podeVerProntuarioPaciente(sessao, pacienteId))) {
    return erro("Este paciente não está no seu escopo.");
  }

  const [resultado] = await db
    .update(pacientes)
    .set({
      alergias: lerLista(formData, "alergias"),
      condicoesCronicas: lerLista(formData, "condicoesCronicas"),
      medicacoesContinuas: lerLista(formData, "medicacoesContinuas"),
    })
    .where(
      and(eq(pacientes.id, pacienteId), eq(pacientes.redeId, sessao.redeId)),
    )
    .returning({ id: pacientes.id });

  if (!resultado) return erro("Paciente não encontrado.");

  revalidatePath(`/pacientes/${pacienteId}`);
  return ok("Ficha clínica atualizada.");
}

/**
 * Anexa um documento ao prontuário (spec §2, §5.4). Vinculado à anotação
 * (tela de atendimento) ou avulso na ficha. Ruling: a unidade do registro é
 * a da anotação (vinculado) ou a do paciente (avulso) — nunca nula, alinhada
 * ao escopo nível-paciente do 0005.
 */
export async function enviarAnexo(
  _estado: EstadoAcao,
  formData: FormData,
): Promise<EstadoAcao> {
  const autorizacao = await autorizarAcao("prontuario.anexar");
  if (!autorizacao.ok) return erro(autorizacao.erro);
  const sessao = autorizacao.sessao;

  const pacienteId = campo(formData, "pacienteId");
  const anotacaoId = campo(formData, "anotacaoId") || null;
  const arquivo = formData.get("arquivo");

  if (!pacienteId) return erro("Paciente não identificado.");
  if (!(arquivo instanceof File)) {
    return erro("Selecione um arquivo para anexar.");
  }
  if (!(await podeVerProntuarioPaciente(sessao, pacienteId))) {
    return erro("Este paciente não está no seu escopo.");
  }

  let unidadeId: string;
  let consultaIdDaAnotacao: string | null = null;

  if (anotacaoId) {
    const [anotacao] = await db
      .select({
        id: prontuarioAnotacoes.id,
        consultaId: prontuarioAnotacoes.consultaId,
        pacienteId: prontuarioAnotacoes.pacienteId,
        unidadeId: prontuarioAnotacoes.unidadeId,
      })
      .from(prontuarioAnotacoes)
      .where(
        and(
          eq(prontuarioAnotacoes.id, anotacaoId),
          eq(prontuarioAnotacoes.redeId, sessao.redeId),
        ),
      )
      .limit(1);
    if (!anotacao || anotacao.pacienteId !== pacienteId) {
      return erro("A anotação informada não pertence a este paciente.");
    }
    unidadeId = anotacao.unidadeId;
    consultaIdDaAnotacao = anotacao.consultaId;
  } else {
    const [paciente] = await db
      .select({ id: pacientes.id, unidadeId: pacientes.unidadeId })
      .from(pacientes)
      .where(
        and(eq(pacientes.id, pacienteId), eq(pacientes.redeId, sessao.redeId)),
      )
      .limit(1);
    if (!paciente) return erro("Paciente não encontrado.");
    unidadeId = paciente.unidadeId;
  }

  const validacao = await validarArquivo(arquivo);
  if (!validacao.ok) return erro(validacao.erro);

  const anexoId = randomUUID();
  const caminho = await salvarArquivo(
    sessao.redeId,
    pacienteId,
    anexoId,
    validacao.extensao,
    validacao.buffer,
  );

  await db.insert(prontuarioAnexos).values({
    id: anexoId,
    redeId: sessao.redeId,
    unidadeId,
    pacienteId,
    anotacaoId,
    autorId: sessao.id,
    nomeOriginal: arquivo.name,
    mimeType: arquivo.type,
    tamanhoBytes: validacao.buffer.byteLength,
    caminho,
  });

  revalidar(pacienteId, consultaIdDaAnotacao);
  return ok("Documento anexado ao prontuário.");
}

/**
 * Remove um anexo (arquivo do disco + linha no banco) dentro da janela —
 * spec §5.4. Sem transação com o fs: o arquivo sai primeiro; se o banco
 * falhar, sobra arquivo órfão no disco (inofensivo) e nunca uma linha
 * apontando para arquivo inexistente.
 */
export async function excluirAnexo(
  _estado: EstadoAcao,
  formData: FormData,
): Promise<EstadoAcao> {
  const autorizacao = await autorizarAcao("prontuario.anexar");
  if (!autorizacao.ok) return erro(autorizacao.erro);
  const sessao = autorizacao.sessao;

  const anexoId = campo(formData, "anexoId");
  if (!anexoId) return erro("Anexo não identificado.");

  const anexo = await anexoPorId(sessao, anexoId);
  if (!anexo) return erro("Anexo não encontrado.");
  if (!anexoRemovivel(anexo, sessao.id)) {
    return erro(
      "A janela de exclusão fechou: anexos avulsos podem ser removidos por 24 horas e os vinculados, enquanto a anotação for editável.",
    );
  }

  const removido = await removerArquivo(anexo.caminho);
  if (!removido) {
    return erro(
      "Não foi possível remover o arquivo do disco. Tente novamente.",
    );
  }

  await db
    .delete(prontuarioAnexos)
    .where(
      and(
        eq(prontuarioAnexos.id, anexoId),
        eq(prontuarioAnexos.redeId, sessao.redeId),
      ),
    );

  revalidar(anexo.pacienteId, null);
  return ok("Anexo removido do prontuário.");
}

/**
 * Destino do documento (unidade do registro): consulta do próprio médico →
 * unidade da consulta (bloqueando cancelado/faltou, igual à anotação — spec
 * §5.1); avulso → unidade do paciente (ruling da Fase 3, nunca nula).
 */
async function resolverDestinoDocumento(
  sessao: Sessao,
  pacienteId: string,
  consultaId: string | null,
): Promise<{ unidadeId: string } | { erro: string }> {
  if (consultaId) {
    if (!sessao.profissionalId) {
      return { erro: "Perfil sem profissional vinculado." };
    }
    const [consulta] = await db
      .select({
        id: agendamentos.id,
        status: agendamentos.status,
        pacienteId: agendamentos.pacienteId,
        unidadeId: agendamentos.unidadeId,
      })
      .from(agendamentos)
      .where(
        and(
          eq(agendamentos.id, consultaId),
          eq(agendamentos.redeId, sessao.redeId),
          eq(agendamentos.profissionalId, sessao.profissionalId),
        ),
      )
      .limit(1);
    if (!consulta) return { erro: "Esta consulta não está na sua agenda." };
    if (consulta.status === "cancelado" || consulta.status === "faltou") {
      return {
        erro: "Esta consulta foi cancelada e não pode receber documentos.",
      };
    }
    if (consulta.pacienteId !== pacienteId) {
      return { erro: "Este paciente não pertence à consulta informada." };
    }
    return { unidadeId: consulta.unidadeId };
  }

  const [paciente] = await db
    .select({ id: pacientes.id, unidadeId: pacientes.unidadeId })
    .from(pacientes)
    .where(
      and(eq(pacientes.id, pacienteId), eq(pacientes.redeId, sessao.redeId)),
    )
    .limit(1);
  if (!paciente) return { erro: "Paciente não encontrado." };
  return { unidadeId: paciente.unidadeId };
}

const MAX_ITENS_RECEITA = 10;

function lerItensReceita(formData: FormData) {
  const medicamentos = formData
    .getAll("medicamento")
    .filter((valor): valor is string => typeof valor === "string");
  const posologias = formData
    .getAll("posologia")
    .filter((valor): valor is string => typeof valor === "string");
  const instrucoes = formData
    .getAll("instrucoes")
    .filter((valor): valor is string => typeof valor === "string");

  const itens: {
    medicamento: string;
    posologia: string;
    instrucoes: string;
  }[] = [];
  for (let i = 0; i < medicamentos.length; i++) {
    const medicamento = medicamentos[i].trim().slice(0, 200);
    if (!medicamento) continue;
    itens.push({
      medicamento,
      posologia: (posologias[i] ?? "").trim().slice(0, 300),
      instrucoes: (instrucoes[i] ?? "").trim().slice(0, 300),
    });
  }
  if (itens.length === 0) return null;
  return itens.slice(0, MAX_ITENS_RECEITA);
}

/** Receita estruturada → jsonb (spec §3.1). Documento permanente. */
export async function gerarReceita(
  _estado: EstadoAcao,
  formData: FormData,
): Promise<EstadoAcao> {
  const autorizacao = await autorizarAcao("prontuario.documentar");
  if (!autorizacao.ok) return erro(autorizacao.erro);
  const sessao = autorizacao.sessao;

  const pacienteId = campo(formData, "pacienteId");
  const consultaId = campo(formData, "consultaId") || null;
  const itens = lerItensReceita(formData);

  if (!pacienteId) return erro("Paciente não identificado.");
  if (!itens) return erro("Escreva ao menos um medicamento.");
  if (!(await podeVerProntuarioPaciente(sessao, pacienteId))) {
    return erro("Este paciente não está no seu escopo.");
  }

  const destino = await resolverDestinoDocumento(
    sessao,
    pacienteId,
    consultaId,
  );
  if ("erro" in destino) return erro(destino.erro);

  await db.insert(prontuarioDocumentos).values({
    redeId: sessao.redeId,
    unidadeId: destino.unidadeId,
    pacienteId,
    consultaId,
    autorId: sessao.id,
    tipo: "receita",
    conteudo: { itens },
  });

  revalidar(pacienteId, consultaId);
  return ok("Receita registrada no prontuário.");
}

function lerAtestado(formData: FormData) {
  const inicio = campo(formData, "inicio");
  const dias = Number(campo(formData, "dias"));
  const cid = opcional(formData, "cid")?.slice(0, 100) ?? null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(inicio)) return null;
  if (!Number.isInteger(dias) || dias < 1 || dias > 90) return null;
  return { inicio, dias, cid };
}

/** Atestado estruturado → jsonb (spec §3.1). Documento permanente. */
export async function gerarAtestado(
  _estado: EstadoAcao,
  formData: FormData,
): Promise<EstadoAcao> {
  const autorizacao = await autorizarAcao("prontuario.documentar");
  if (!autorizacao.ok) return erro(autorizacao.erro);
  const sessao = autorizacao.sessao;

  const pacienteId = campo(formData, "pacienteId");
  const consultaId = campo(formData, "consultaId") || null;
  const conteudo = lerAtestado(formData);

  if (!pacienteId) return erro("Paciente não identificado.");
  if (!conteudo) {
    return erro(
      "Informe a data de início e uma quantidade de dias entre 1 e 90.",
    );
  }
  if (!(await podeVerProntuarioPaciente(sessao, pacienteId))) {
    return erro("Este paciente não está no seu escopo.");
  }

  const destino = await resolverDestinoDocumento(
    sessao,
    pacienteId,
    consultaId,
  );
  if ("erro" in destino) return erro(destino.erro);

  await db.insert(prontuarioDocumentos).values({
    redeId: sessao.redeId,
    unidadeId: destino.unidadeId,
    pacienteId,
    consultaId,
    autorId: sessao.id,
    tipo: "atestado",
    conteudo,
  });

  revalidar(pacienteId, consultaId);
  return ok("Atestado registrado no prontuário.");
}
