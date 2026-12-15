import { NextResponse, type NextRequest } from "next/server";

import { acaoDaRota, can } from "@/lib/permissions";
import {
  COOKIE_SESSAO,
  lerTokenSessao,
  type ClaimsSessao,
} from "@/lib/auth/session";

/**
 * Primeira barreira de acesso. A segunda fica nos Server Components
 * (`exigirPermissao`) e nas Server Actions (`autorizarAcao`).
 */
export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const claims: ClaimsSessao | null = await lerTokenSessao(
    request.cookies.get(COOKIE_SESSAO)?.value,
  );

  const semCache = (resposta: NextResponse) => {
    // Nada de tela de login ou de clínica em cache de proxy/navegador.
    resposta.headers.set("Cache-Control", "no-store, max-age=0");
    return resposta;
  };

  // A landing em / é pública; quem já tem sessão vai direto para a plataforma.
  if (pathname === "/") {
    if (claims) {
      return semCache(NextResponse.redirect(new URL("/inicio", request.url)));
    }
    return semCache(NextResponse.next());
  }

  // Convite/redefinição de senha: público — o token na query é a credencial.
  if (pathname === "/definir-senha") {
    return semCache(NextResponse.next());
  }

  // Self-serve signup: público; quem já tem sessão vai direto para a plataforma.
  if (pathname === "/criar-conta") {
    if (claims) {
      return semCache(NextResponse.redirect(new URL("/inicio", request.url)));
    }
    return semCache(NextResponse.next());
  }

  if (pathname === "/login") {
    if (claims) {
      return semCache(NextResponse.redirect(new URL("/inicio", request.url)));
    }
    return semCache(NextResponse.next());
  }

  if (!claims) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("proxima", `${pathname}${search}`);
    return semCache(NextResponse.redirect(url));
  }

  const acao = acaoDaRota(pathname);
  if (acao && !can(claims, acao)) {
    const url = request.nextUrl.clone();
    url.pathname = "/sem-acesso";
    url.search = "";
    return semCache(NextResponse.redirect(url));
  }

  return semCache(NextResponse.next());
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|robots.txt).*)"],
};
