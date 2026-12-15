"use server";

import { revalidatePath } from "next/cache";
import { and, eq, gte, lt, sql } from "drizzle-orm";

import { db } from "@/db";
import { agendamentos, pacientes } from "@/db/schema";
import { campo, erro, numero, ok, opcional } from "@/lib/actions/helpers";
import type { EstadoAcao } from "@/components/ui/form-dialog";
import { autorizarAcao } from "@/lib/auth/server";
import type { Sessao } from "@/lib/auth/server";
import { dataHoraLocal, limitesDoDia } from "@/lib/format";

function revalidar() {
  revalidatePath("/agenda");
  revalidatePath("/inicio");
}

export async function criarAgendamento(
  _estado: EstadoAcao,
  formData: FormData,
): Promise<EstadoAcao> {
  const autorizacao = await autorizarAcao("agenda.criar");
  if (!autorizacao.ok) return erro(autorizacao.erro);
  const sessao = autorizacao.sessao;

  const unidadeId =
    sessao.perfil === "admin_rede"
      ? campo(formData, "unidadeId")
      : (sessao.unidadeId ?? "");
  const pacienteId = campo(formData, "pacienteId");
  const profissionalId = campo(formData, "profissionalId");
  const dia = campo(formData, "data");
  const hora = campo(formData, "hora");

  if (!unidadeId) return erro("Escolha a unidade do atendimento.");
  if (!pacienteId) return erro("Escolha o paciente.");
  if (!profissionalId) return erro("Escolha o profissional.");
  if (!dia || !hora) return erro("Informe a data e a hora da consulta.");

  const iniciaEm = dataHoraLocal(dia, hora);
  if (Number.isNaN(iniciaEm.getTime())) {
    return erro("Data ou hora inválida. Confira os campos e tente de novo.");
  }

  const [paciente] = await db
    .select({ nome: pacientes.nome })
    .from(pacientes)
    .where(
      sessao.perfil === "admin_rede"
        ? eq(pacientes.id, pacienteId)
        : and(eq(pacientes.id, pacienteId), eq(pacientes.unidadeId, unidadeId)),
    )
    .limit(1);

  if (!paciente) {
    return erro("Este paciente não pertence à unidade selecionada.");
  }

  // P1-7 (decisão de produto: avisar e permitir): se o profissional já tem
  // consulta no mesmo intervalo, grava igual e devolve a mensagem com aviso —
  // encaixes existem, mas a recepção precisa saber que criou um conflito.
  const duracao = numero(formData, "duracao", 30);
  const novoInicio = iniciaEm;
  const novoFim = new Date(iniciaEm.getTime() + duracao * 60 * 1000);
  const { inicio: diaInicio, fim: diaFim } = limitesDoDia(dia);
  const noMesmoDia = await db
    .select({
      iniciaEm: agendamentos.iniciaEm,
      duracaoMinutos: agendamentos.duracaoMinutos,
    })
    .from(agendamentos)
    .where(
      and(
        eq(agendamentos.profissionalId, profissionalId),
        eq(agendamentos.redeId, sessao.redeId),
        sql`${agendamentos.status} <> 'cancelado'`,
        gte(agendamentos.iniciaEm, diaInicio),
        lt(agendamentos.iniciaEm, diaFim),
      ),
    );
  const conflito = noMesmoDia.find((c) => {
    const fim = new Date(c.iniciaEm.getTime() + c.duracaoMinutos * 60 * 1000);
    return novoInicio < fim && novoFim > c.iniciaEm;
  });

  await db.insert(agendamentos).values({
    redeId: sessao.redeId,
    unidadeId,
    pacienteId,
    profissionalId,
    iniciaEm,
    duracaoMinutos: duracao,
    tipo: (campo(formData, "tipo") || "retorno") as "retorno",
    status: "agendado",
    motivo: opcional(formData, "motivo"),
  });

  revalidar();
  if (conflito) {
    const horaDe = (quando: Date) =>
      quando.toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "America/Sao_Paulo",
      });
    return {
      ok: true,
      mensagem: `Consulta marcada para ${paciente.nome}.`,
      aviso: `Esse profissional já atende das ${horaDe(
        conflito.iniciaEm,
      )} às ${horaDe(
        new Date(
          conflito.iniciaEm.getTime() +
            conflito.duracaoMinutos * 60 * 1000,
        ),
      )} nesse dia — confirme que é um encaixe.`,
    };
  }
  return ok(`Consulta marcada para ${paciente.nome}.`);
}

async function mudarStatus(
  formData: FormData,
  acao: "agenda.confirmar",
  proximo: "confirmado" | "cancelado",
): Promise<EstadoAcao> {
  const autorizacao = await autorizarAcao(acao);
  if (!autorizacao.ok) return erro(autorizacao.erro);
  const sessao = autorizacao.sessao;

  const id = campo(formData, "agendamentoId");
  if (!id) return erro("Não identificamos a consulta. Recarregue a página.");

  await mudarStatusPorId(sessao, id, proximo);
  return ok(
    proximo === "confirmado"
      ? "Consulta confirmada com o paciente."
      : "Consulta cancelada. O horário já está livre.",
  );
}

/** Núcleo compartilhado pelas duas formas de chamada (form e programática). */
async function mudarStatusPorId(
  sessao: Sessao,
  id: string,
  proximo: "confirmado" | "cancelado",
): Promise<void> {
  await db
    .update(agendamentos)
    .set({ status: proximo })
    .where(
      sessao.perfil === "admin_rede"
        ? and(eq(agendamentos.id, id), eq(agendamentos.redeId, sessao.redeId))
        : and(
            eq(agendamentos.id, id),
            eq(agendamentos.redeId, sessao.redeId),
            eq(agendamentos.unidadeId, sessao.unidadeId ?? ""),
          ),
    );

  revalidar();
}

/**
 * Chamada PROGRAMÁTICA do cliente (menu de contexto da agenda). O submit de
 * form dentro do dropdown do Radix morre quando o menu desmonta no clique
 * (race ponteiro×submit) — chamar a action direto é à prova disso.
 */
export async function confirmarPresenca(agendamentoId: string): Promise<void> {
  const autorizacao = await autorizarAcao("agenda.confirmar");
  if (!autorizacao.ok) throw new Error(autorizacao.erro);
  await mudarStatusPorId(autorizacao.sessao, agendamentoId, "confirmado");
}

export async function cancelarConsultaMarcada(
  agendamentoId: string,
): Promise<void> {
  const autorizacao = await autorizarAcao("agenda.confirmar");
  if (!autorizacao.ok) throw new Error(autorizacao.erro);
  await mudarStatusPorId(autorizacao.sessao, agendamentoId, "cancelado");
}

export async function confirmarAgendamento(
  _estado: EstadoAcao,
  formData: FormData,
): Promise<EstadoAcao> {
  return mudarStatus(formData, "agenda.confirmar", "confirmado");
}

export async function cancelarAgendamento(
  _estado: EstadoAcao,
  formData: FormData,
): Promise<EstadoAcao> {
  return mudarStatus(formData, "agenda.confirmar", "cancelado");
}

/** Versão para <form action={...}> direto (menus de contexto). */
export async function confirmarConsulta(formData: FormData): Promise<void> {
  await mudarStatus(formData, "agenda.confirmar", "confirmado");
}

export async function cancelarConsulta(formData: FormData): Promise<void> {
  await mudarStatus(formData, "agenda.confirmar", "cancelado");
}

