import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const LIMITE_BYTES = 10 * 1024 * 1024; // 10 MB — spec §2

const MIMES_PERMITIDOS: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
};

/** Extensão → MIME, para gravar o Content-Type correto no objeto do Storage. */
const MIME_POR_EXTENSAO: Record<string, string> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  png: "image/png",
};

export type ValidacaoArquivo =
  | { ok: true; buffer: Buffer; extensao: string }
  | { ok: false; erro: string };

/**
 * Whitelist de MIME + limite de 10 MB (spec §2). O MIME vem do navegador
 * (atribuído pela extensão do arquivo); a validação server-side é a
 * barreira única — o cliente só tem `accept` para orientar.
 */
export async function validarArquivo(arquivo: File): Promise<ValidacaoArquivo> {
  if (arquivo.size === 0) {
    return { ok: false, erro: "Selecione um arquivo para anexar." };
  }
  const extensao = MIMES_PERMITIDOS[arquivo.type];
  if (!extensao) {
    return { ok: false, erro: "Formato não permitido. Use PDF, JPG ou PNG." };
  }
  if (arquivo.size > LIMITE_BYTES) {
    return {
      ok: false,
      erro: "O arquivo passa de 10 MB. Reduza antes de anexar.",
    };
  }
  const buffer = Buffer.from(await arquivo.arrayBuffer());
  if (buffer.byteLength > LIMITE_BYTES) {
    return {
      ok: false,
      erro: "O arquivo passa de 10 MB. Reduza antes de anexar.",
    };
  }
  return { ok: true, buffer, extensao };
}

// ─────────────────────────────────────────────────────────────────────────────
// Backend Supabase Storage (P1-1) — REST puro com fetch (portável ao edge).
// Bucket PRIVADO; toda operação é server-side com a secret key — o app é a
// única barreira de autorização (a rota de download valida sessão + escopo).
// Caminho no bucket = o mesmo do FS: <redeId>/<pacienteId>/<anexoId>.<ext>
// (defesa em profundidade: o caminho não cruza tenant mesmo com query errada).
// ─────────────────────────────────────────────────────────────────────────────

const BUCKET = process.env.SUPABASE_BUCKET ?? "anexos-prontu";
const TIMEOUT_MS = 30000;

function credenciaisSupabase(): { url: string; chave: string } | null {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/$/, "");
  const chave = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!url || !chave) return null;
  return { url, chave };
}

let bucketGarantido: Promise<void> | null = null;

/** Cria o bucket privado se não existir (idempotente, 1× por processo). */
function garantirBucket(cred: { url: string; chave: string }): Promise<void> {
  if (!bucketGarantido) {
    bucketGarantido = (async () => {
      const verificacao = await fetch(
        `${cred.url}/storage/v1/bucket/${BUCKET}`,
        {
          headers: { Authorization: `Bearer ${cred.chave}` },
          signal: AbortSignal.timeout(TIMEOUT_MS),
        },
      );
      if (verificacao.ok) return;
      const criar = await fetch(`${cred.url}/storage/v1/bucket`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cred.chave}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: BUCKET, public: false }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!criar.ok) {
        throw new Error(
          `Não foi possível criar o bucket ${BUCKET} (${criar.status}).`,
        );
      }
    })().catch((erro) => {
      bucketGarantido = null; // falha → permite tentar de novo na próxima
      throw erro;
    });
  }
  return bucketGarantido;
}

async function salvarNoSupabase(
  redeId: string,
  pacienteId: string,
  anexoId: string,
  extensao: string,
  buffer: Buffer,
): Promise<string> {
  const cred = credenciaisSupabase()!;
  await garantirBucket(cred);
  const caminhoRelativo = `${redeId}/${pacienteId}/${anexoId}.${extensao}`;
  const resposta = await fetch(
    `${cred.url}/storage/v1/object/${BUCKET}/${caminhoRelativo}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cred.chave}`,
        "Content-Type": MIME_POR_EXTENSAO[extensao] ?? "application/octet-stream",
        "x-upsert": "true",
      },
      body: new Uint8Array(buffer),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    },
  );
  if (!resposta.ok) {
    throw new Error(`Falha ao gravar anexo no Storage (${resposta.status}).`);
  }
  return caminhoRelativo;
}

async function lerNoSupabase(caminhoRelativo: string): Promise<Buffer | null> {
  const cred = credenciaisSupabase()!;
  const resposta = await fetch(
    `${cred.url}/storage/v1/object/authenticated/${BUCKET}/${caminhoRelativo}`,
    {
      headers: { Authorization: `Bearer ${cred.chave}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    },
  );
  if (resposta.status === 404) return null;
  if (!resposta.ok) {
    console.error("[anexos] leitura falhou no Storage:", resposta.status);
    return null;
  }
  return Buffer.from(await resposta.arrayBuffer());
}

async function removerNoSupabase(caminhoRelativo: string): Promise<boolean> {
  const cred = credenciaisSupabase()!;
  // DELETE usa a rota de administração (sem o prefixo /authenticated/ —
  // que é somente leitura para usuários).
  const resposta = await fetch(
    `${cred.url}/storage/v1/object/${BUCKET}/${caminhoRelativo}`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${cred.chave}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    },
  );
  return resposta.ok || resposta.status === 404;
}

// ─────────────────────────────────────────────────────────────────────────────
// Backend local (fallback de desenvolvimento — ANEXOS_DIR ou <projeto>/.anexos)
// ─────────────────────────────────────────────────────────────────────────────

function diretorioBase(): string {
  return process.env.ANEXOS_DIR ?? path.join(process.cwd(), ".anexos");
}

/** Garante que o caminho não escapa da pasta base (banco adulterado). */
function caminhoAbsoluto(caminhoRelativo: string): string {
  const base = path.resolve(diretorioBase());
  const absoluto = path.resolve(base, caminhoRelativo);
  if (absoluto !== base && !absoluto.startsWith(base + path.sep)) {
    throw new Error("Caminho de anexos inválido.");
  }
  return absoluto;
}

async function salvarLocal(
  redeId: string,
  pacienteId: string,
  anexoId: string,
  extensao: string,
  buffer: Buffer,
): Promise<string> {
  const caminhoRelativo = `${redeId}/${pacienteId}/${anexoId}.${extensao}`;
  const destino = caminhoAbsoluto(caminhoRelativo);
  await mkdir(path.dirname(destino), { recursive: true });
  await writeFile(destino, buffer);
  return caminhoRelativo;
}

// ─────────────────────────────────────────────────────────────────────────────
// Interface única — mesma assinatura para os dois backends.
// ─────────────────────────────────────────────────────────────────────────────

/** Grava o arquivo e devolve o caminho relativo a guardar no banco. */
export async function salvarArquivo(
  redeId: string,
  pacienteId: string,
  anexoId: string,
  extensao: string,
  buffer: Buffer,
): Promise<string> {
  const cred = credenciaisSupabase();
  if (cred) return salvarNoSupabase(redeId, pacienteId, anexoId, extensao, buffer);
  return salvarLocal(redeId, pacienteId, anexoId, extensao, buffer);
}

/** Null = arquivo sumido/indisponível (não revela nada além disso ao chamador). */
export async function lerArquivo(
  caminhoRelativo: string,
): Promise<Buffer | null> {
  const cred = credenciaisSupabase();
  if (cred) return lerNoSupabase(caminhoRelativo);
  try {
    return await readFile(caminhoAbsoluto(caminhoRelativo));
  } catch {
    return null;
  }
}

/** False = não conseguiu remover (arquivo já ausente conta como removido). */
export async function removerArquivo(caminhoRelativo: string): Promise<boolean> {
  const cred = credenciaisSupabase();
  if (cred) return removerNoSupabase(caminhoRelativo);
  try {
    await unlink(caminhoAbsoluto(caminhoRelativo));
    return true;
  } catch (erro) {
    const codigo = (erro as NodeJS.ErrnoException).code;
    return codigo === "ENOENT";
  }
}
