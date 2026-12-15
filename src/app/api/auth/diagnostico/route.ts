import { NextResponse } from "next/server";
import { count } from "drizzle-orm";

import { db } from "@/db";
import { agendamentos, pacientes, usuariosPerfis } from "@/db/schema";
import { COOKIE_SESSAO, lerTokenSessao } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

/**
 * Diagnóstico do acesso. Ajuda a entender por que alguém não consegue entrar
 * sem expor nenhum dado de paciente.
 */
export async function GET(request: Request) {
  const cookie = request.headers.get("cookie") ?? "";
  const bruto = cookie
    .split(";")
    .map((parte) => parte.trim())
    .find((parte) => parte.startsWith(`${COOKIE_SESSAO}=`))
    ?.slice(COOKIE_SESSAO.length + 1);

  const claims = await lerTokenSessao(bruto);

  let base = {
    usuarios: 0,
    pacientes: 0,
    agendamentos: 0,
    erro: null as string | null,
    causa: null as string | null,
  };
  try {
    const [usuarios] = await db.select({ total: count() }).from(usuariosPerfis);
    const [pacientesTotal] = await db.select({ total: count() }).from(pacientes);
    const [agendamentosTotal] = await db
      .select({ total: count() })
      .from(agendamentos);
    base = {
      usuarios: Number(usuarios?.total ?? 0),
      pacientes: Number(pacientesTotal?.total ?? 0),
      agendamentos: Number(agendamentosTotal?.total ?? 0),
      erro: null,
      causa: null,
    };
  } catch (erro) {
    // Drizzle embrulha a falha ("Failed query: …") — o motivo real do pg fica
    // na `cause`. Sem ele, o diagnóstico não diz se é rede, TLS ou senha.
    const causa = (erro as { cause?: unknown })?.cause;
    const mensagemCausa =
      causa instanceof Error
        ? causa.message
        : causa != null
          ? String(causa)
          : null;
    base = {
      ...base,
      erro: erro instanceof Error ? erro.message : "erro no banco",
      causa: mensagemCausa,
    };
  }

  return NextResponse.json(
    {
      banco: base.erro ? "sem resposta" : "ok",
      base,
      cookiePresente: Boolean(bruto),
      cookieValido: Boolean(claims),
      perfil: claims?.perfil ?? null,
      httpsDetectado: (request.headers.get("x-forwarded-proto") ?? "") || "não informado",
      modoSenha: process.env.SENHA_DEMO_HASH
        ? "hash compartilhado (MODO_DEMO)"
        : "senha própria por usuário",
      agora: new Date().toISOString(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
