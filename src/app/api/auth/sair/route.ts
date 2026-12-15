import { chegouPorHttps, redirecionarSemSessao } from "@/lib/auth/rota";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  return redirecionarSemSessao("/login", chegouPorHttps(request));
}

export async function GET(request: Request) {
  return redirecionarSemSessao("/login", chegouPorHttps(request));
}
