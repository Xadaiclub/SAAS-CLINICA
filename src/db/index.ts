import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import { getCloudflareContext } from "@opennextjs/cloudflare";

import * as schema from "./schema";

/**
 * Conexão PREGUIÇOSA: `next build` importa os módulos das rotas para coletar
 * configuração — lançar "DATABASE_URL is required" no import quebra o build
 * de qualquer plataforma onde o segredo não existe em tempo de build
 * (Cloudflare Pages, por exemplo). O erro agora só ocorre na primeira query.
 */
let _pool: Pool | null = null;
let _db: NodePgDatabase<typeof schema> | null = null;

/**
 * No Workers, o binding HYPERDRIVE mantém as conexões com o Supabase sempre
 * quentes na rede do Cloudflare (elimina o cold connect TCP que hangava).
 * Fora do Workers (build/local/Node), cai no DATABASE_URL do processo.
 */
function connectionString(): string {
  try {
    const { env } = getCloudflareContext();
    const hyperdrive = (env as { HYPERDRIVE?: { connectionString?: string } })
      .HYPERDRIVE;
    if (hyperdrive?.connectionString) return hyperdrive.connectionString;
  } catch {
    // Fora de um request do Workers — segue para o env do processo.
  }
  return process.env.DATABASE_URL ?? "";
}

function inicializar(): NodePgDatabase<typeof schema> {
  if (_db) return _db;
  const databaseUrl = connectionString();
  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL is required — defina a connection string do banco no ambiente de execução.",
    );
  }
  const globalForDb = globalThis as typeof globalThis & {
    __prontuPgPool?: Pool;
  };
  _pool =
    globalForDb.__prontuPgPool ??
    new Pool({
      connectionString: databaseUrl,
      // Cold connect no edge pode HANGAR (workerd cancela com "hung" — ver
      // observability 2026-12-15). Timeout converte o hang em erro limpo
      // (a ação devolve mensagem amigável e o usuário retenta).
      connectionTimeoutMillis: 10000,
      // Pool enxuto por isolate: cada isolate do edge mantém conexões próprias.
      max: 3,
      idleTimeoutMillis: 30000,
      keepAlive: true,
    });
  if (process.env.NODE_ENV !== "production") {
    globalForDb.__prontuPgPool = _pool;
  }
  _db = drizzle(_pool, { schema });
  return _db;
}

/**
 * Proxy transparente: todos os `db.select/insert/transaction/...` seguem
 * funcionando sem mudar nenhum call-site — só inicializam o pool na 1ª vez.
 */
export const db = new Proxy({} as NodePgDatabase<typeof schema>, {
  get(_alvo, prop, receptor) {
    const real = inicializar();
    const valor = Reflect.get(real as object, prop, real);
    return typeof valor === "function" ? valor.bind(real) : valor;
  },
});
