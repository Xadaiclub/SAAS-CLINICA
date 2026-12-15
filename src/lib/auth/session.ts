/**
 * Token de sessão assinado (HMAC-SHA256 via Web Crypto).
 * Funciona no middleware (edge) e no servidor Node — sem dependências nativas.
 *
 * Quando migrar para Supabase Auth, troque `getSessao()` em `src/lib/auth/server.ts`
 * por `supabase.auth.getUser()` + leitura do perfil em `usuarios_perfis`.
 * O restante do app (menu, rotas, telas) não precisa mudar.
 */

import type { Perfil } from "@/lib/permissions";

export const COOKIE_SESSAO = "vitalia_sessao";
export const MAX_AGE_SESSAO = 60 * 60 * 8; // 8 horas — turno da clínica

/** A requisição veio por HTTPS? (proxy costuma avisar por x-forwarded-proto) */
export function chegouPorHttps(cabecalhos: Headers): boolean {
  const proto =
    cabecalhos.get("x-forwarded-proto") ?? cabecalhos.get("x-forwarded-protocol");
  if (proto) return proto.split(",")[0].trim() === "https";
  return false;
}

export type ClaimsSessao = {
  sub: string;
  nome: string;
  email: string;
  perfil: Perfil;
  redeId: string;
  unidadeId: string | null;
};

function segredo(): string {
  // `||` de propósito: variável definida porém vazia também precisa ser ignorada,
  // senão o HMAC tenta assinar com uma chave de tamanho zero e quebra o login.
  const valor =
    process.env.AUTH_SECRET || process.env.SUPABASE_JWT_SECRET || "";
  // O valor de exemplo do scaffold conta como "não configurado" — em produção
  // ele assinaria sessões com um segredo público (cookie forjável).
  const ehExemplo = valor === "troque-por-um-segredo-longo-e-aleatorio";
  if (valor.length >= 8 && !ehExemplo) return valor;
  // Produção NUNCA assina sessão com segredo ausente/curto/exemplo (P0-5).
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "AUTH_SECRET ausente, curto ou com o valor de exemplo — defina um segredo longo e aleatório (ex.: openssl rand -base64 32) antes de subir. Sessões assinadas com segredo conhecido seriam forjáveis.",
    );
  }
  return "vitalia-care-scaffold-dev-secret-padrao-local";
}

/**
 * Cabeçalho Set-Cookie montado manualmente para controlar cada atributo.
 *
 * Por que não usamos `SameSite=Lax` (padrão confortável)?
 * O preview desta aplicação roda dentro de um iframe em outro domínio —
 * contexto de terceiros. Com `Lax`, o navegador guarda o cookie mas **não o
 * reenvia** nas requisições seguintes do iframe, e a pessoa volta ao login
 * sem nenhuma mensagem. Por isso:
 *
 *  - HTTPS (preview e produção): `SameSite=None; Secure; Partitioned`.
 *    `Partitioned` (CHIPS) é justamente o mecanismo que mantém o cookie
 *    funcionando em iframe mesmo com cookies de terceiros bloqueados.
 *  - HTTP (localhost): `SameSite=None` sem `Secure` é descartado pelos
 *    navegadores, então usamos `Lax`, suficiente fora do iframe.
 */
export function cabecalhoCookie(
  nome: string,
  valor: string,
  https: boolean,
  maxAge: number = MAX_AGE_SESSAO,
): string {
  const partes = [`${nome}=${valor}`, "Path=/", "HttpOnly"];
  if (https) {
    partes.push("SameSite=None", "Secure", "Partitioned", `Max-Age=${maxAge}`);
  } else {
    partes.push("SameSite=Lax", `Max-Age=${maxAge}`);
  }
  return partes.join("; ");
}

/** A requisição veio por HTTPS? Proxy costuma avisar por x-forwarded-proto. */
export function chegouPorHttpsCabecalhos(headers: Headers): boolean {
  const proto = headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim() === "https";
  return false;
}

function paraBase64url(bytes: Uint8Array): string {
  let binario = "";
  for (const byte of bytes) binario += String.fromCharCode(byte);
  return btoa(binario).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function deBase64url(valor: string): Uint8Array {
  const normalizado = valor.replace(/-/g, "+").replace(/_/g, "/");
  const preenchido = normalizado + "=".repeat((4 - (normalizado.length % 4)) % 4);
  const binario = atob(preenchido);
  const bytes = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
  return bytes;
}

async function assinar(conteudo: string): Promise<string> {
  const chave = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(segredo()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const assinatura = await crypto.subtle.sign(
    "HMAC",
    chave,
    new TextEncoder().encode(conteudo),
  );
  return paraBase64url(new Uint8Array(assinatura));
}

export async function criarTokenSessao(
  claims: ClaimsSessao,
): Promise<string> {
  const corpo = paraBase64url(new TextEncoder().encode(JSON.stringify(claims)));
  const assinatura = await assinar(corpo);
  return `${corpo}.${assinatura}`;
}

export async function lerTokenSessao(
  token: string | undefined | null,
): Promise<ClaimsSessao | null> {
  if (!token) return null;
  const [corpo, assinatura] = token.split(".");
  if (!corpo || !assinatura) return null;
  const esperada = await assinar(corpo);
  if (esperada !== assinatura) return null;
  try {
    const json = JSON.parse(new TextDecoder().decode(deBase64url(corpo)));
    if (!json?.sub || !json?.perfil) return null;
    return json as ClaimsSessao;
  } catch {
    return null;
  }
}
