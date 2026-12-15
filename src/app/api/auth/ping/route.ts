import { NextResponse } from "next/server";

import { COOKIE_TESTE } from "@/lib/auth/rota";
import { cabecalhoCookie } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

/**
 * Sonda de cookies, em duas chamadas:
 *  1. `GET /api/auth/ping`          → garante o cookie de teste
 *  2. `GET /api/auth/ping?verificar=1` → diz se o navegador o devolveu
 *
 * Serve para avisar com clareza quando o navegador bloqueia cookies
 * (comum em quadro incorporado), em vez de deixar a pessoa presa no login.
 */
export async function GET(request: Request) {
  const https = (request.headers.get("x-forwarded-proto") ?? "")
    .split(",")[0]
    .trim() === "https";

  const cookies = request.headers.get("cookie") ?? "";
  const recebeu = cookies
    .split(";")
    .map((parte) => parte.trim())
    .some((parte) => parte.startsWith(`${COOKIE_TESTE}=`));

  const verificar = new URL(request.url).searchParams.has("verificar");
  const resposta = NextResponse.json(
    {
      cookieRecebido: recebeu,
      verificar,
      contexto: https ? "https" : "http",
    },
    { headers: { "Cache-Control": "no-store" } },
  );

  if (!verificar) {
    resposta.headers.append(
      "set-cookie",
      cabecalhoCookie(COOKIE_TESTE, "1", https, 120),
    );
  } else if (recebeu) {
    resposta.headers.append(
      "set-cookie",
      cabecalhoCookie(COOKIE_TESTE, "", https, 0),
    );
  }

  return resposta;
}
