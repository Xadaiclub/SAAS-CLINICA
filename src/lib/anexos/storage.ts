import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const LIMITE_BYTES = 10 * 1024 * 1024; // 10 MB — spec §2

const MIMES_PERMITIDOS: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
};

/** Pasta base dos anexos (env com fallback para <projeto>/.anexos). */
function diretorioBase(): string {
  return process.env.ANEXOS_DIR ?? path.join(process.cwd(), ".anexos");
}

/**
 * Resolve o caminho absoluto de um caminho relativo gerado pelo app
 * (`<redeId>/<pacienteId>/<anexoId>.<ext>`) e garante que ele não escapa
 * da pasta base (defesa contra caminho vindo do banco adulterado).
 */
function caminhoAbsoluto(caminhoRelativo: string): string {
  const base = path.resolve(diretorioBase());
  const absoluto = path.resolve(base, caminhoRelativo);
  if (absoluto !== base && !absoluto.startsWith(base + path.sep)) {
    throw new Error("Caminho de anexo inválido.");
  }
  return absoluto;
}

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

/** Grava o arquivo e devolve o caminho relativo a guardar no banco. */
export async function salvarArquivo(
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

/** Null = arquivo sumiu do disco (não revela nada além disso ao chamador). */
export async function lerArquivo(
  caminhoRelativo: string,
): Promise<Buffer | null> {
  try {
    return await readFile(caminhoAbsoluto(caminhoRelativo));
  } catch {
    return null;
  }
}

/** False = não conseguiu remover (arquivo já ausente conta como removido). */
export async function removerArquivo(caminhoRelativo: string): Promise<boolean> {
  try {
    await unlink(caminhoAbsoluto(caminhoRelativo));
    return true;
  } catch (erro) {
    const codigo = (erro as NodeJS.ErrnoException).code;
    return codigo === "ENOENT";
  }
}
