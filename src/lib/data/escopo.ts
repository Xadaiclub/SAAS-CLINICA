import { asc, eq, inArray } from "drizzle-orm";

import { db } from "@/db";
import { agendamentos, unidades } from "@/db/schema";
import type { Sessao } from "@/lib/auth/server";

export type OpcaoUnidade = { id: string; nome: string };

/**
 * Unidades que o usuário pode ver. admin_rede: todas. Demais perfis: a própria.
 */
export async function unidadesVisiveis(
  sessao: Sessao,
): Promise<OpcaoUnidade[]> {
  if (sessao.perfil === "admin_rede") {
    return db
      .select({ id: unidades.id, nome: unidades.nome })
      .from(unidades)
      .where(eq(unidades.redeId, sessao.redeId))
      .orderBy(asc(unidades.nome));
  }
  return sessao.unidadeId
    ? [{ id: sessao.unidadeId, nome: sessao.unidadeNome ?? "Unidade" }]
    : [];
}

/** Condição de isolamento por unidade, aplicada a todas as consultas. */
export function filtroUnidade(
  sessao: Sessao,
  unidadeParam?: string | null,
) {
  if (sessao.perfil === "medico") {
    // Profissional enxerga a própria agenda, em qualquer unidade.
    return undefined;
  }
  if (sessao.perfil === "admin_rede") {
    return unidadeParam ? eq(agendamentos.unidadeId, unidadeParam) : undefined;
  }
  return sessao.unidadeId ? eq(agendamentos.unidadeId, sessao.unidadeId) : undefined;
}

/** Unidade efetivamente usada ao criar registros. */
export function unidadeAtiva(
  sessao: Sessao,
  unidadeParam?: string | null,
): string | null {
  if (sessao.perfil === "admin_rede") return unidadeParam ?? null;
  return sessao.unidadeId;
}

export async function unidadesDaRede(redeId: string) {
  return db
    .select()
    .from(unidades)
    .where(eq(unidades.redeId, redeId))
    .orderBy(asc(unidades.nome));
}

export async function unidadePorId(redeId: string, unidadeId: string) {
  const [linha] = await db
    .select()
    .from(unidades)
    .where(inArray(unidades.id, [unidadeId]))
    .limit(1);
  return linha && linha.redeId === redeId ? linha : null;
}
