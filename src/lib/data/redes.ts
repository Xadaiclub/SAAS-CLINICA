import { asc, sql } from "drizzle-orm";

import { db } from "@/db";
import { redes, unidades, usuariosPerfis } from "@/db/schema";

export type RedeComResumo = {
  id: string;
  nome: string;
  slug: string;
  criadoEm: Date;
  unidades: number;
  usuarios: number;
};

/**
 * Back-office do dono do SaaS: todas as redes da plataforma com resumo de
 * tamanho. Fora do escopo por perfil — esta função só alimenta o
 * provisionamento (rota gated por redes.provisionar + ehDonoDoSaas).
 */
export async function listarRedes(): Promise<RedeComResumo[]> {
  return db
    .select({
      id: redes.id,
      nome: redes.nome,
      slug: redes.slug,
      criadoEm: redes.criadoEm,
      unidades: sql<number>`(
        select count(*)::int from unidades u where u.rede_id = ${redes.id}
      )`,
      usuarios: sql<number>`(
        select count(*)::int from usuarios_perfis up
        where up.rede_id = ${redes.id}
      )`,
    })
    .from(redes)
    .orderBy(asc(redes.criadoEm));
}
