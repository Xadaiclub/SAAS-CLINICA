import { and, asc, count, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { agendamentos, profissionais, unidades, usuariosPerfis } from "@/db/schema";
import type { Sessao } from "@/lib/auth/server";
import type { Perfil } from "@/lib/permissions";

export async function buscarProfissionais(
  sessao: Sessao,
  unidadeParam?: string | null,
) {
  const filtros = [eq(profissionais.redeId, sessao.redeId)];

  if (sessao.perfil === "admin_rede") {
    if (unidadeParam) filtros.push(eq(profissionais.unidadeId, unidadeParam));
  } else if (sessao.unidadeId) {
    filtros.push(eq(profissionais.unidadeId, sessao.unidadeId));
  }

  return db
    .select({
      id: profissionais.id,
      nome: profissionais.nome,
      especialidade: profissionais.especialidade,
      conselhoRegistro: profissionais.conselhoRegistro,
      telefone: profissionais.telefone,
      ativo: profissionais.ativo,
      unidadeId: profissionais.unidadeId,
      unidadeNome: unidades.nome,
      consultasHoje: sql<number>`(
        select count(*) from ${agendamentos} a
        where a.profissional_id = ${profissionais.id}
          and a.inicia_em::date = current_date
          and a.status in ('agendado','confirmado')
      )`,
    })
    .from(profissionais)
    .innerJoin(unidades, eq(unidades.id, profissionais.unidadeId))
    .where(and(...filtros))
    .orderBy(asc(profissionais.nome));
}

export async function contarProfissionais(
  sessao: Sessao,
  unidadeParam?: string | null,
): Promise<number> {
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

export type UsuarioLista = {
  id: string;
  nome: string;
  email: string;
  telefone: string | null;
  perfil: Perfil;
  status: "ativo" | "convite_pendente" | "inativo";
  unidadeNome: string | null;
  ultimoAcesso: Date | null;
};

export async function buscarUsuarios(
  sessao: Sessao,
  unidadeParam?: string | null,
): Promise<UsuarioLista[]> {
  const filtros = [eq(usuariosPerfis.redeId, sessao.redeId)];

  if (sessao.perfil !== "admin_rede" && sessao.unidadeId) {
    filtros.push(eq(usuariosPerfis.unidadeId, sessao.unidadeId));
  } else if (unidadeParam && sessao.perfil === "admin_rede") {
    filtros.push(eq(usuariosPerfis.unidadeId, unidadeParam));
  }

  const linhas = await db
    .select({
      id: usuariosPerfis.id,
      nome: usuariosPerfis.nome,
      email: usuariosPerfis.email,
      telefone: usuariosPerfis.telefone,
      perfil: usuariosPerfis.perfil,
      status: usuariosPerfis.status,
      unidadeNome: unidades.nome,
      ultimoAcesso: usuariosPerfis.ultimoAcesso,
    })
    .from(usuariosPerfis)
    .leftJoin(unidades, eq(unidades.id, usuariosPerfis.unidadeId))
    .where(and(...filtros))
    .orderBy(asc(usuariosPerfis.nome));

  return linhas;
}
