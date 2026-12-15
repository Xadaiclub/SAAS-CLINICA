import { readFile } from "node:fs/promises";
import path from "node:path";
import { sql } from "drizzle-orm";

import { db } from "@/db";
import { emModoDemo } from "@/lib/auth/demo";

let garantido: Promise<void> | null = null;

/**
 * Garante que o banco tenha as unidades e as contas de exemplo.
 * Roda uma única vez por processo, e só quando a base está vazia —
 * assim um ambiente novo nunca deixa a pessoa sem conseguir entrar.
 *
 * SOMENTE em MODO_DEMO: em produção a base vazia fica vazia — o fluxo
 * real de entrada é o self-serve (/criar-conta), nunca contas de exemplo
 * com senha conhecida (P0-4 do relatório de produção).
 */
export async function garantirDadosDeExemplo(): Promise<void> {
  if (!emModoDemo()) return;
  if (!garantido) {
    garantido = (async () => {
      const [rede] = await db
        .select({ total: sql<number>`count(*)` })
        .from(sql`redes`);

      if (Number(rede?.total ?? 0) > 0) return;

      const arquivo = path.join(
        process.cwd(),
        "supabase",
        "migrations",
        "0003_seed.sql",
      );
      const conteudo = await readFile(arquivo, "utf8");
      await db.execute(sql.raw(conteudo));
    })().catch((erro) => {
      // Falhou (ex.: arquivo ausente em deploy serverless)? Permite tentar de novo.
      garantido = null;
      throw erro;
    });
  }
  return garantido;
}
