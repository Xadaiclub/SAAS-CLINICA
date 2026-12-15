/**
 * Aplica as migrations SQL de supabase/migrations/ em ordem, na conexão
 * DATABASE_URL. Serve para o Postgres local E para o Supabase de produção.
 *
 * Uso:
 *   node scripts/aplicar-migrations.mjs                  # aplica tudo
 *   node scripts/aplicar-migrations.mjs --skip=0003      # pula o seed de exemplo
 *   DATABASE_URL=... node scripts/aplicar-migrations.mjs # alvo explícito
 *
 * Lê DATABASE_URL do ambiente ou do .env do projeto. Idempotência é
 * responsabilidade dos arquivos (os do projeto são re-executáveis).
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import pg from "pg";

const raiz = process.cwd();
const pasta = path.join(raiz, "supabase", "migrations");

function lerDatabaseUrl() {
  // A máquina tem DATABASE_URL=file:./dev.db no nível de USUÁRIO (sobra de
  // Prisma, ver AGENTS.md) — vence o .env e o pg não sabe usá-lo. Se o valor
  // do ambiente não é postgres, o .env do projeto manda.
  const doAmbiente = process.env.DATABASE_URL;
  const env = readFileSync(path.join(raiz, ".env"), "utf8");
  const linha = env
    .split("\n")
    .find((l) => l.trim().startsWith("DATABASE_URL="));
  const doArquivo = linha?.slice("DATABASE_URL=".length).trim();
  if (doAmbiente && doAmbiente.startsWith("postgres")) return doAmbiente;
  if (doArquivo) return doArquivo;
  if (doAmbiente) return doAmbiente;
  throw new Error("DATABASE_URL não definido no ambiente nem no .env.");
}

const skips = process.argv
  .filter((a) => a.startsWith("--skip="))
  .flatMap((a) => a.slice("--skip=".length).split(","));

const arquivos = readdirSync(pasta)
  .filter((f) => f.endsWith(".sql"))
  .sort()
  .filter((f) => !skips.some((s) => f.startsWith(s)));

if (arquivos.length === 0) {
  console.error("Nenhuma migration para aplicar.");
  process.exit(1);
}

const cliente = new pg.Client({ connectionString: lerDatabaseUrl() });
await cliente.connect();

for (const arquivo of arquivos) {
  const conteudo = readFileSync(path.join(pasta, arquivo), "utf8");
  process.stdout.write(`${arquivo} ... `);
  await cliente.query(conteudo);
  console.log("ok");
}

await cliente.end();
console.log(
  `Concluído: ${arquivos.length} arquivo(s)${
    skips.length ? ` (pulados: ${skips.join(", ")})` : ""
  }.`,
);
