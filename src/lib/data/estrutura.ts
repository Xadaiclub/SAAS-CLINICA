import { and, asc, count, eq, gte, lt, sql } from "drizzle-orm";

import { db } from "@/db";
import { agendamentos, pacientes, profissionais, unidades, usuariosPerfis } from "@/db/schema";
import type { Sessao } from "@/lib/auth/server";
import { chaveDia, limitesDoDia } from "@/lib/format";

export async function listarUnidades(redeId: string) {
  return db
    .select({
      id: unidades.id,
      nome: unidades.nome,
      cidade: unidades.cidade,
      uf: unidades.uf,
      endereco: unidades.endereco,
      telefone: unidades.telefone,
      status: unidades.status,
      pacientes: sql<number>`(
        select count(*) from ${pacientes} p where p.unidade_id = ${unidades.id}
      )`,
      profissionais: sql<number>`(
        select count(*) from ${profissionais} pr
        where pr.unidade_id = ${unidades.id} and pr.ativo = true
      )`,
      usuarios: sql<number>`(
        select count(*) from ${usuariosPerfis} u where u.unidade_id = ${unidades.id}
      )`,
      consultasHoje: sql<number>`(
        select count(*) from ${agendamentos} a
        where a.unidade_id = ${unidades.id}
          and a.inicia_em::date = current_date
          and a.status in ('agendado','confirmado')
      )`,
    })
    .from(unidades)
    .where(eq(unidades.redeId, redeId))
    .orderBy(asc(unidades.nome));
}

export type PainelResumo = {
  consultasHoje: number;
  consultasFuturas: number;
  faltasSemana: number;
  ocupacao: number;
  pacientesAtivos: number;
  profissionaisAtivos: number;
};

/** Números do dia/semana respeitando o escopo do perfil. */
export async function resumoDoPainel(
  sessao: Sessao,
  unidadeParam?: string | null,
): Promise<PainelResumo> {
  const agora = new Date();
  const dia = chaveDia(agora);
  const { inicio, fim } = limitesDoDia(dia);
  const fimSemana = new Date(inicio.getTime() + 7 * 24 * 60 * 60 * 1000);

  const base = [eq(agendamentos.redeId, sessao.redeId)];
  if (sessao.perfil !== "medico") {
    if (sessao.perfil === "admin_rede") {
      if (unidadeParam) base.push(eq(agendamentos.unidadeId, unidadeParam));
    } else if (sessao.unidadeId) {
      base.push(eq(agendamentos.unidadeId, sessao.unidadeId));
    }
  }
  if (sessao.perfil === "medico" && sessao.profissionalId) {
    base.push(eq(agendamentos.profissionalId, sessao.profissionalId));
  }

  const [hoje] = await db
    .select({
      agendadas: count(),
    })
    .from(agendamentos)
    .where(
      and(
        ...base,
        gte(agendamentos.iniciaEm, inicio),
        lt(agendamentos.iniciaEm, fim),
      ),
    );

  const [semana] = await db
    .select({
      faltas: sql<number>`count(*) filter (where ${agendamentos.status} = 'faltou')`,
      total: count(),
    })
    .from(agendamentos)
    .where(
      and(
        ...base,
        gte(agendamentos.iniciaEm, inicio),
        lt(agendamentos.iniciaEm, fimSemana),
      ),
    );

  const [futuras] = await db
    .select({ total: count() })
    .from(agendamentos)
    .where(and(...base, gte(agendamentos.iniciaEm, fim)));

  const pacientesAtivos = await contarPacientes(sessao, unidadeParam);
  const profissionaisAtivos = await contarProfissionais(sessao, unidadeParam);

  const agendadasHoje = Number(hoje?.agendadas ?? 0);
  const totalSemana = Number(semana?.total ?? 0);
  const faltas = Number(semana?.faltas ?? 0);

  return {
    consultasHoje: agendadasHoje,
    consultasFuturas: Number(futuras?.total ?? 0),
    faltasSemana: faltas,
    ocupacao: totalSemana > 0 ? Math.min(100, Math.round((agendadasHoje / 16) * 100)) : 0,
    pacientesAtivos,
    profissionaisAtivos,
  };
}

async function contarPacientes(sessao: Sessao, unidadeParam?: string | null) {
  const filtros = [eq(pacientes.redeId, sessao.redeId)];
  if (sessao.perfil === "admin_rede") {
    if (unidadeParam) filtros.push(eq(pacientes.unidadeId, unidadeParam));
  } else if (sessao.unidadeId) {
    filtros.push(eq(pacientes.unidadeId, sessao.unidadeId));
  }
  const [linha] = await db
    .select({ total: count() })
    .from(pacientes)
    .where(and(...filtros));
  return Number(linha?.total ?? 0);
}

async function contarProfissionais(
  sessao: Sessao,
  unidadeParam?: string | null,
) {
  const filtros = [eq(profissionais.redeId, sessao.redeId), eq(profissionais.ativo, true)];
  if (sessao.perfil === "admin_rede") {
    if (unidadeParam) filtros.push(eq(profissionais.unidadeId, unidadeParam));
  } else if (sessao.unidadeId) {
    filtros.push(eq(profissionais.unidadeId, sessao.unidadeId));
  }
  const [linha] = await db
    .select({ total: count() })
    .from(profissionais)
    .where(and(...filtros));
  return Number(linha?.total ?? 0);
}
