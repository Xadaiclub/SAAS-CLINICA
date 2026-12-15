/**
 * Launcher do desenvolvimento (`npm run dev`).
 *
 * Ele existe por dois motivos desta máquina — não remova:
 *
 * 1. `D:` é FAT32 e o Turbopack precisa criar junction points, que FAT32 não
 *    suporta (os error 1, "Função incorreta"). Por isso `--webpack`.
 * 2. Esta máquina tem `DATABASE_URL=file:./dev.db` definido como variável de
 *    ambiente de USUÁRIO (sobra de um projeto Prisma/SQLite). Variável de
 *    processo ganha de arquivos `.env` no Next.js, e o `pg` acabava
 *    conectando sem senha (SASL: client password must be a string).
 *    Aqui o valor do `.env` vence sempre; o fallback é o mesmo URL fixado
 *    em `drizzle.config.json`.
 */
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

function databaseUrlDoDotEnv() {
  try {
    const linha = readFileSync(path.join(raiz, ".env"), "utf8")
      .split("\n")
      .find((l) => l.trimStart().startsWith("DATABASE_URL="));
    return linha ? linha.trim().slice("DATABASE_URL=".length) : null;
  } catch {
    return null;
  }
}

process.env.DATABASE_URL =
  databaseUrlDoDotEnv() ||
  "postgresql://postgres:postgres@127.0.0.1:5432/vitalia_db";

const filho = spawn(
  process.execPath,
  [
    path.join(raiz, "node_modules", "next", "dist", "bin", "next"),
    "dev",
    "--webpack",
    ...process.argv.slice(2),
  ],
  { stdio: "inherit", env: process.env },
);

filho.on("exit", (codigo, sinal) => {
  if (sinal) process.kill(process.pid, sinal);
  process.exit(codigo ?? 0);
});
