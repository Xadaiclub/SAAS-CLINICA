import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { usuariosPerfis } from "@/db/schema";
import {
  COOKIE_SESSAO,
  MAX_AGE_SESSAO,
  cabecalhoCookie,
  criarTokenSessao,
} from "@/lib/auth/session";

/** Cookie de teste, usado para descobrir se o navegador aceita cookies aqui. */
export const COOKIE_TESTE = "vitalia_teste";

/**
 * Redirecionamento RELATIVO. `NextResponse.redirect()` exige URL absoluta e,
 * atrás de proxy (preview, HTTPS terminado fora), o host interno vaza para o
 * `Location` e o navegador se perde. Caminho relativo funciona sempre.
 */
function novaResposta(destino: string, status: 303 | 307 = 303) {
  const rota = destino.startsWith("/") && !destino.startsWith("//")
    ? destino
    : "/inicio";
  return new NextResponse<null>(null, {
    status,
    headers: { Location: rota, "Cache-Control": "no-store" },
  });
}

/** Volta para o login mostrando a mensagem de erro, sem expor o host interno. */
export function redirecionarComErro(mensagem: string) {
  const resposta = novaResposta(`/login?erro=${encodeURIComponent(mensagem)}`);
  return resposta;
}

export function redirecionarSemSessao(destino: string, https = false) {
  const resposta = novaResposta(destino);
  resposta.headers.append(
    "set-cookie",
    cabecalhoCookie(COOKIE_SESSAO, "", https, 0),
  );
  return resposta;
}

export async function redirecionarComSessao(
  destino: string,
  usuarioId: string,
  https: boolean,
): Promise<NextResponse<null>> {
  const resposta = novaResposta(destino);

  const [linha] = await db
    .select({
      id: usuariosPerfis.id,
      nome: usuariosPerfis.nome,
      email: usuariosPerfis.email,
      perfil: usuariosPerfis.perfil,
      redeId: usuariosPerfis.redeId,
      unidadeId: usuariosPerfis.unidadeId,
    })
    .from(usuariosPerfis)
    .where(eq(usuariosPerfis.id, usuarioId))
    .limit(1);

  if (!linha) {
    return redirecionarComErro(
      "Não encontramos o seu cadastro. Fale com o gestor da unidade.",
    );
  }

  const token = await criarTokenSessao({
    sub: linha.id,
    nome: linha.nome,
    email: linha.email,
    perfil: linha.perfil,
    redeId: linha.redeId,
    unidadeId: linha.unidadeId ?? null,
  });

  resposta.headers.append(
    "set-cookie",
    cabecalhoCookie(COOKIE_SESSAO, token, https, MAX_AGE_SESSAO),
  );

  return resposta;
}

/** A requisição veio por HTTPS? Proxy costuma avisar por x-forwarded-proto. */
export function chegouPorHttps(request: Request): boolean {
  const proto = request.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim() === "https";
  return false;
}

/** Caminho de volta seguro (evita open redirect). */
export function destinoSeguro(valor: string | null): string {
  if (valor && valor.startsWith("/") && !valor.startsWith("//")) return valor;
  return "/inicio";
}

export async function marcarAcesso(usuarioId: string): Promise<void> {
  await db
    .update(usuariosPerfis)
    .set({ ultimoAcesso: new Date() })
    .where(eq(usuariosPerfis.id, usuarioId));
}
