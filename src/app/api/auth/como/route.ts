import { eq } from "drizzle-orm";

import { db } from "@/db";
import { usuariosPerfis } from "@/db/schema";
import {
  chegouPorHttps,
  redirecionarComErro,
  redirecionarComSessao,
} from "@/lib/auth/rota";
import { garantirDadosDeExemplo } from "@/lib/auth/seed";

export const dynamic = "force-dynamic";

/**
 * Seletor "Ver como" da sidebar: troca de perfil sem passar pelo login.
 * Fica em rota (não em Server Action) pela mesma razão do /api/auth/entrar.
 */
export async function POST(request: Request) {
  const formulario = await request.formData().catch(() => null);
  const email = String(formulario?.get("email") ?? "").toLowerCase();

  if (!email) {
    return redirecionarComErro("Escolha um acesso para continuar.");
  }

  await garantirDadosDeExemplo().catch(() => undefined);

  const [usuario] = await db
    .select({ id: usuariosPerfis.id, status: usuariosPerfis.status })
    .from(usuariosPerfis)
    .where(eq(usuariosPerfis.email, email))
    .limit(1);

  if (!usuario || usuario.status === "inativo") {
    return redirecionarComErro("Este acesso não está disponível.");
  }

  return redirecionarComSessao(
    "/inicio",
    usuario.id,
    chegouPorHttps(request),
  );
}
