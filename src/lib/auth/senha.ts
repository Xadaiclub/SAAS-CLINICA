import {
  createHash,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback) as (
  senha: string,
  salt: Buffer,
  length: number,
  opcoes: { N: number; r: number; p: number },
) => Promise<Buffer>;

const PARAMS = { N: 16384, r: 8, p: 1 };
const SALT_BYTES = 16;
const KEY_LENGTH = 64;
const PREFIXO = "s2";
const TOKEN_BYTES = 32;

/** Política: 8 a 72 caracteres (72 = limite prático do scrypt/bcrypt). */
export function validarPoliticaSenha(senha: string): string | null {
  if (senha.length < 8) return "A senha precisa de pelo menos 8 caracteres.";
  if (senha.length > 72) return "A senha não pode passar de 72 caracteres.";
  return null;
}

/** Formato "s2:<salt-hex>:<hash-hex>" — nunca logar o retorno. */
export async function gerarHashSenha(senha: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const derivada = await scrypt(
    senha.normalize("NFKC"),
    salt,
    KEY_LENGTH,
    PARAMS,
  );
  return `${PREFIXO}:${salt.toString("hex")}:${derivada.toString("hex")}`;
}

/** Comparação em tempo constante; formato inválido = false. */
export async function conferirSenha(
  senha: string,
  armazenada: string,
): Promise<boolean> {
  const [prefixo, saltHex, hashHex] = armazenada.split(":");
  if (prefixo !== PREFIXO || !saltHex || !hashHex) return false;
  const salt = Buffer.from(saltHex, "hex");
  const esperada = Buffer.from(hashHex, "hex");
  const derivada = await scrypt(
    senha.normalize("NFKC"),
    salt,
    esperada.length,
    PARAMS,
  );
  return esperada.equals(derivada);
}

/** Token do link (base64url) + hash para guardar no banco. */
export function gerarTokenConvite(): { token: string; tokenHash: string } {
  const token = randomBytes(TOKEN_BYTES).toString("base64url");
  return { token, tokenHash: SHA256(token) };
}

export function SHA256(texto: string): string {
  return createHash("sha256").update(texto).digest("hex");
}
