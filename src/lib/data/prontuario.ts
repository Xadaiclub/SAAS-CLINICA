import { and, asc, desc, eq, gte, inArray, lte } from "drizzle-orm";

import { db } from "@/db";
import {
  agendamentos,
  pacientes,
  prontuarioAnexos,
  prontuarioAnotacaoVersoes,
  prontuarioAnotacoes,
  prontuarioDocumentos,
  profissionais,
  redes,
  unidades,
  usuariosPerfis,
} from "@/db/schema";
import type { Sessao } from "@/lib/auth/server";
import { chaveDia, limitesDoDia } from "@/lib/format";

const JANELA_EDICAO_MS = 24 * 60 * 60 * 1000; // 24 horas — spec §2/§5.4

export type ConsultaAtendimento = {
  id: string;
  iniciaEm: Date;
  status: string;
  duracaoMinutos: number;
  tipo: string;
  motivo: string | null;
  pacienteId: string;
  pacienteNome: string;
  profissionalNome: string;
  unidadeNome: string;
};

export type AnotacaoProntuario = {
  id: string;
  pacienteId: string;
  consultaId: string | null;
  autorId: string;
  autorNome: string;
  queixa: string;
  observacao: string;
  conduta: string;
  criadoEm: Date;
  atualizadoEm: Date;
  editavelAte: Date;
};

export type VersaoProntuario = {
  id: string;
  anotacaoId: string;
  versao: number;
  queixa: string;
  observacao: string;
  conduta: string;
  criadoEm: Date;
};

/**
 * Escopo de leitura do prontuário:
 * admin_rede → rede; gestor → unidade; médico → pacientes com consulta
 * registrada no profissional dele (qualquer status).
 */
export async function podeVerProntuarioPaciente(
  sessao: Sessao,
  pacienteId: string,
): Promise<boolean> {
  if (sessao.perfil === "admin_rede") {
    const [linha] = await db
      .select({ id: pacientes.id })
      .from(pacientes)
      .where(
        and(eq(pacientes.id, pacienteId), eq(pacientes.redeId, sessao.redeId)),
      )
      .limit(1);
    return Boolean(linha);
  }

  if (sessao.perfil === "gestor_unidade") {
    const [linha] = await db
      .select({ id: pacientes.id })
      .from(pacientes)
      .where(
        and(
          eq(pacientes.id, pacienteId),
          eq(pacientes.redeId, sessao.redeId),
          eq(pacientes.unidadeId, sessao.unidadeId ?? ""),
        ),
      )
      .limit(1);
    return Boolean(linha);
  }

  if (!sessao.profissionalId) return false;
  const [consulta] = await db
    .select({ id: agendamentos.id })
    .from(agendamentos)
    .where(
      and(
        eq(agendamentos.redeId, sessao.redeId),
        eq(agendamentos.pacienteId, pacienteId),
        eq(agendamentos.profissionalId, sessao.profissionalId),
      ),
    )
    .limit(1);
  return Boolean(consulta);
}

export async function buscarConsultaParaAtendimento(
  sessao: Sessao,
  consultaId: string,
): Promise<ConsultaAtendimento | null> {
  if (!sessao.profissionalId) return null;
  const [linha] = await db
    .select({
      id: agendamentos.id,
      iniciaEm: agendamentos.iniciaEm,
      status: agendamentos.status,
      duracaoMinutos: agendamentos.duracaoMinutos,
      tipo: agendamentos.tipo,
      motivo: agendamentos.motivo,
      pacienteId: pacientes.id,
      pacienteNome: pacientes.nome,
      profissionalNome: profissionais.nome,
      unidadeNome: unidades.nome,
    })
    .from(agendamentos)
    .innerJoin(pacientes, eq(pacientes.id, agendamentos.pacienteId))
    .innerJoin(unidades, eq(unidades.id, agendamentos.unidadeId))
    .innerJoin(profissionais, eq(profissionais.id, agendamentos.profissionalId))
    .where(
      and(
        eq(agendamentos.id, consultaId),
        eq(agendamentos.redeId, sessao.redeId),
        eq(agendamentos.profissionalId, sessao.profissionalId),
      ),
    )
    .limit(1);
  return linha ?? null;
}

export async function anotacaoDaConsulta(
  sessao: Sessao,
  consultaId: string,
): Promise<AnotacaoProntuario | null> {
  const [linha] = await db
    .select({
      id: prontuarioAnotacoes.id,
      pacienteId: prontuarioAnotacoes.pacienteId,
      consultaId: prontuarioAnotacoes.consultaId,
      autorId: prontuarioAnotacoes.autorId,
      autorNome: usuariosPerfis.nome,
      queixa: prontuarioAnotacoes.queixa,
      observacao: prontuarioAnotacoes.observacao,
      conduta: prontuarioAnotacoes.conduta,
      criadoEm: prontuarioAnotacoes.criadoEm,
      atualizadoEm: prontuarioAnotacoes.atualizadoEm,
      editavelAte: prontuarioAnotacoes.editavelAte,
    })
    .from(prontuarioAnotacoes)
    .innerJoin(usuariosPerfis, eq(usuariosPerfis.id, prontuarioAnotacoes.autorId))
    .where(
      and(
        eq(prontuarioAnotacoes.consultaId, consultaId),
        eq(prontuarioAnotacoes.redeId, sessao.redeId),
      ),
    )
    .orderBy(desc(prontuarioAnotacoes.criadoEm))
    .limit(1);
  return linha ?? null;
}

export async function anotacoesDoPaciente(
  sessao: Sessao,
  pacienteId: string,
): Promise<AnotacaoProntuario[]> {
  if (!(await podeVerProntuarioPaciente(sessao, pacienteId))) return [];
  return db
    .select({
      id: prontuarioAnotacoes.id,
      pacienteId: prontuarioAnotacoes.pacienteId,
      consultaId: prontuarioAnotacoes.consultaId,
      autorId: prontuarioAnotacoes.autorId,
      autorNome: usuariosPerfis.nome,
      queixa: prontuarioAnotacoes.queixa,
      observacao: prontuarioAnotacoes.observacao,
      conduta: prontuarioAnotacoes.conduta,
      criadoEm: prontuarioAnotacoes.criadoEm,
      atualizadoEm: prontuarioAnotacoes.atualizadoEm,
      editavelAte: prontuarioAnotacoes.editavelAte,
    })
    .from(prontuarioAnotacoes)
    .innerJoin(usuariosPerfis, eq(usuariosPerfis.id, prontuarioAnotacoes.autorId))
    .where(
      and(
        eq(prontuarioAnotacoes.pacienteId, pacienteId),
        eq(prontuarioAnotacoes.redeId, sessao.redeId),
      ),
    )
    .orderBy(desc(prontuarioAnotacoes.criadoEm));
}

/**
 * A anotação é editável pelo autor enquanto a janela de 24h estiver aberta
 * (spec §2). Helper fora do componente: `Date.now()` é impuro e o lint de
 * pureza do React proíbe chamá-lo durante o render.
 */
export function anotacaoEditavel(
  anotacao: { autorId: string; editavelAte: Date } | null | undefined,
  sessaoId: string,
): boolean {
  return Boolean(
    anotacao &&
      anotacao.autorId === sessaoId &&
      anotacao.editavelAte.getTime() > Date.now(),
  );
}

export async function versoesDasAnotacoes(
  sessao: Sessao,
  anotacaoIds: string[],
): Promise<VersaoProntuario[]> {
  if (anotacaoIds.length === 0) return [];
  const idsValidos: string[] = [];
  const anotacoes = await db
    .select({
      id: prontuarioAnotacoes.id,
      pacienteId: prontuarioAnotacoes.pacienteId,
    })
    .from(prontuarioAnotacoes)
    .where(inArray(prontuarioAnotacoes.id, anotacaoIds));
  for (const anotacao of anotacoes) {
    if (await podeVerProntuarioPaciente(sessao, anotacao.pacienteId)) {
      idsValidos.push(anotacao.id);
    }
  }
  if (idsValidos.length === 0) return [];
  return db
    .select({
      id: prontuarioAnotacaoVersoes.id,
      anotacaoId: prontuarioAnotacaoVersoes.anotacaoId,
      versao: prontuarioAnotacaoVersoes.versao,
      queixa: prontuarioAnotacaoVersoes.queixa,
      observacao: prontuarioAnotacaoVersoes.observacao,
      conduta: prontuarioAnotacaoVersoes.conduta,
      criadoEm: prontuarioAnotacaoVersoes.criadoEm,
    })
    .from(prontuarioAnotacaoVersoes)
    .where(inArray(prontuarioAnotacaoVersoes.anotacaoId, idsValidos))
    .orderBy(desc(prontuarioAnotacaoVersoes.versao));
}

export type FichaClinica = {
  alergias: string[];
  condicoesCronicas: string[];
  medicacoesContinuas: string[];
};

/**
 * Ficha clínica resumida (spec §5.2). Null = paciente fora do escopo de
 * prontuário do perfil — a chamada sempre vem de tela já gated por
 * `prontuario.ver`, o re-check é a defesa em profundidade padrão do módulo.
 */
export async function fichaClinicaDoPaciente(
  sessao: Sessao,
  pacienteId: string,
): Promise<FichaClinica | null> {
  if (!(await podeVerProntuarioPaciente(sessao, pacienteId))) return null;
  const [linha] = await db
    .select({
      alergias: pacientes.alergias,
      condicoesCronicas: pacientes.condicoesCronicas,
      medicacoesContinuas: pacientes.medicacoesContinuas,
    })
    .from(pacientes)
    .where(
      and(eq(pacientes.id, pacienteId), eq(pacientes.redeId, sessao.redeId)),
    )
    .limit(1);
  if (!linha) return null;
  return {
    alergias: linha.alergias ?? [],
    condicoesCronicas: linha.condicoesCronicas ?? [],
    medicacoesContinuas: linha.medicacoesContinuas ?? [],
  };
}

export type DocumentoProntuario = {
  id: string;
  tipo: "receita" | "atestado";
  conteudo: unknown;
  pacienteId: string;
  consultaId: string | null;
  autorId: string;
  autorNome: string;
  criadoEm: Date;
};

/** Shapes do jsonb — spec §3.1. Os validadores são a única interpretação. */
export type ConteudoReceita = {
  itens: { medicamento: string; posologia: string; instrucoes: string }[];
};

export type ConteudoAtestado = {
  inicio: string; // YYYY-MM-DD
  dias: number;
  cid: string | null;
};

export function lerConteudoReceita(conteudo: unknown): ConteudoReceita | null {
  if (typeof conteudo !== "object" || conteudo === null) return null;
  const itens = (conteudo as { itens?: unknown }).itens;
  if (!Array.isArray(itens) || itens.length === 0) return null;
  const validos: ConteudoReceita["itens"] = [];
  for (const item of itens) {
    if (typeof item !== "object" || item === null) return null;
    const { medicamento, posologia, instrucoes } = item as Record<
      string,
      unknown
    >;
    if (typeof medicamento !== "string" || medicamento.length === 0) return null;
    validos.push({
      medicamento,
      posologia: typeof posologia === "string" ? posologia : "",
      instrucoes: typeof instrucoes === "string" ? instrucoes : "",
    });
  }
  return { itens: validos };
}

export function lerConteudoAtestado(
  conteudo: unknown,
): ConteudoAtestado | null {
  if (typeof conteudo !== "object" || conteudo === null) return null;
  const { inicio, dias, cid } = conteudo as Record<string, unknown>;
  if (typeof inicio !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(inicio)) {
    return null;
  }
  if (
    typeof dias !== "number" ||
    !Number.isInteger(dias) ||
    dias < 1 ||
    dias > 90
  ) {
    return null;
  }
  return {
    inicio,
    dias,
    cid: typeof cid === "string" && cid.length > 0 ? cid : null,
  };
}

export async function documentosDoPaciente(
  sessao: Sessao,
  pacienteId: string,
): Promise<DocumentoProntuario[]> {
  if (!(await podeVerProntuarioPaciente(sessao, pacienteId))) return [];
  return db
    .select({
      id: prontuarioDocumentos.id,
      tipo: prontuarioDocumentos.tipo,
      conteudo: prontuarioDocumentos.conteudo,
      pacienteId: prontuarioDocumentos.pacienteId,
      consultaId: prontuarioDocumentos.consultaId,
      autorId: prontuarioDocumentos.autorId,
      autorNome: usuariosPerfis.nome,
      criadoEm: prontuarioDocumentos.criadoEm,
    })
    .from(prontuarioDocumentos)
    .innerJoin(
      usuariosPerfis,
      eq(usuariosPerfis.id, prontuarioDocumentos.autorId),
    )
    .where(
      and(
        eq(prontuarioDocumentos.pacienteId, pacienteId),
        eq(prontuarioDocumentos.redeId, sessao.redeId),
      ),
    )
    .orderBy(desc(prontuarioDocumentos.criadoEm));
}

export type DocumentoParaImpressao = DocumentoProntuario & {
  pacienteNome: string;
  pacienteNascimento: string | null;
  unidadeNome: string;
  unidadeEndereco: string;
  redeNome: string;
};

/** Documento completo para a página imprimível — escopo resolvido (spec §5.3). */
export async function documentoParaImpressao(
  sessao: Sessao,
  documentoId: string,
): Promise<DocumentoParaImpressao | null> {
  const [linha] = await db
    .select({
      id: prontuarioDocumentos.id,
      tipo: prontuarioDocumentos.tipo,
      conteudo: prontuarioDocumentos.conteudo,
      pacienteId: prontuarioDocumentos.pacienteId,
      consultaId: prontuarioDocumentos.consultaId,
      autorId: prontuarioDocumentos.autorId,
      autorNome: usuariosPerfis.nome,
      criadoEm: prontuarioDocumentos.criadoEm,
      pacienteNome: pacientes.nome,
      pacienteNascimento: pacientes.dataNascimento,
      unidadeNome: unidades.nome,
      unidadeEndereco: unidades.endereco,
      redeNome: redes.nome,
    })
    .from(prontuarioDocumentos)
    .innerJoin(
      usuariosPerfis,
      eq(usuariosPerfis.id, prontuarioDocumentos.autorId),
    )
    .innerJoin(pacientes, eq(pacientes.id, prontuarioDocumentos.pacienteId))
    .innerJoin(unidades, eq(unidades.id, prontuarioDocumentos.unidadeId))
    .innerJoin(redes, eq(redes.id, prontuarioDocumentos.redeId))
    .where(
      and(
        eq(prontuarioDocumentos.id, documentoId),
        eq(prontuarioDocumentos.redeId, sessao.redeId),
      ),
    )
    .limit(1);
  if (!linha) return null;
  if (!(await podeVerProntuarioPaciente(sessao, linha.pacienteId))) return null;
  return linha;
}

/**
 * Consulta `agendado`/`confirmado` DE HOJE do próprio médico para este
 * paciente — base do botão "Iniciar atendimento" no header da ficha
 * (mesma regra do "Próximo paciente" do início). Null = nada atendível hoje.
 */
export async function consultaAtendivelHoje(
  sessao: Sessao,
  pacienteId: string,
): Promise<{ id: string } | null> {
  if (sessao.perfil !== "medico" || !sessao.profissionalId) return null;
  const { inicio, fim } = limitesDoDia(chaveDia());
  const [linha] = await db
    .select({ id: agendamentos.id })
    .from(agendamentos)
    .where(
      and(
        eq(agendamentos.redeId, sessao.redeId),
        eq(agendamentos.pacienteId, pacienteId),
        eq(agendamentos.profissionalId, sessao.profissionalId),
        inArray(agendamentos.status, ["agendado", "confirmado"]),
        gte(agendamentos.iniciaEm, inicio),
        lte(agendamentos.iniciaEm, fim),
      ),
    )
    .orderBy(asc(agendamentos.iniciaEm))
    .limit(1);
  return linha ?? null;
}

export type AnexoProntuario = {
  id: string;
  pacienteId: string;
  anotacaoId: string | null;
  autorId: string;
  autorNome: string;
  nomeOriginal: string;
  mimeType: string;
  tamanhoBytes: number;
  caminho: string;
  criadoEm: Date;
  /** Janela de edição da anotação-mãe (null quando o anexo é avulso). */
  editavelAteAnotacao: Date | null;
};

const SELECAO_ANEXO = {
  id: prontuarioAnexos.id,
  pacienteId: prontuarioAnexos.pacienteId,
  anotacaoId: prontuarioAnexos.anotacaoId,
  autorId: prontuarioAnexos.autorId,
  autorNome: usuariosPerfis.nome,
  nomeOriginal: prontuarioAnexos.nomeOriginal,
  mimeType: prontuarioAnexos.mimeType,
  tamanhoBytes: prontuarioAnexos.tamanhoBytes,
  caminho: prontuarioAnexos.caminho,
  criadoEm: prontuarioAnexos.criadoEm,
  editavelAteAnotacao: prontuarioAnotacoes.editavelAte,
} as const;

function queryAnexos() {
  return db
    .select(SELECAO_ANEXO)
    .from(prontuarioAnexos)
    .innerJoin(usuariosPerfis, eq(usuariosPerfis.id, prontuarioAnexos.autorId))
    .leftJoin(
      prontuarioAnotacoes,
      eq(prontuarioAnotacoes.id, prontuarioAnexos.anotacaoId),
    );
}

export async function anexosDoPaciente(
  sessao: Sessao,
  pacienteId: string,
): Promise<AnexoProntuario[]> {
  if (!(await podeVerProntuarioPaciente(sessao, pacienteId))) return [];
  return queryAnexos()
    .where(
      and(
        eq(prontuarioAnexos.pacienteId, pacienteId),
        eq(prontuarioAnexos.redeId, sessao.redeId),
      ),
    )
    .orderBy(desc(prontuarioAnexos.criadoEm));
}

/** Anexo único com escopo resolvido — usado pela rota de download e pela exclusão. */
export async function anexoPorId(
  sessao: Sessao,
  anexoId: string,
): Promise<AnexoProntuario | null> {
  const [linha] = await queryAnexos()
    .where(
      and(
        eq(prontuarioAnexos.id, anexoId),
        eq(prontuarioAnexos.redeId, sessao.redeId),
      ),
    )
    .limit(1);
  if (!linha) return null;
  if (!(await podeVerProntuarioPaciente(sessao, linha.pacienteId))) return null;
  return linha;
}

/**
 * Regra de remoção (spec §5.4): só o autor; anexo avulso removível por 24h
 * desde o `criado_em`; anexo vinculado enquanto a anotação-mãe for editável.
 * Helper fora do componente — `Date.now()` no render viola pureza (ruling Fase 1).
 */
export function anexoRemovivel(
  anexo:
    | {
        autorId: string;
        anotacaoId: string | null;
        criadoEm: Date;
        editavelAteAnotacao: Date | null;
      }
    | null
    | undefined,
  sessaoId: string,
): boolean {
  if (!anexo || anexo.autorId !== sessaoId) return false;
  const limite = anexo.anotacaoId
    ? anexo.editavelAteAnotacao
    : new Date(anexo.criadoEm.getTime() + JANELA_EDICAO_MS);
  return Boolean(limite && limite.getTime() > Date.now());
}
