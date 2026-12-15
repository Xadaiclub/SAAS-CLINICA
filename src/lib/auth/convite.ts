import { eq } from "drizzle-orm";

import { db } from "@/db";
import { usuariosPerfis } from "@/db/schema";
import { gerarTokenConvite } from "@/lib/auth/senha";

/**
 * Gera token de convite/redefinição para o usuário (validade de 48 h),
 * limpa a senha atual e devolve o TOKEN para montar o link.
 *
 * Módulo interno do backend (sem "use server"): NÃO pode ser exportado de um
 * arquivo "use server" — viraria endpoint público de geração de token.
 * Chamadores: actions gated (criarUsuario, criarRede, gerarLinkAcesso).
 */
export async function gerarTokenParaUsuario(
  usuarioId: string,
): Promise<string | null> {
  const [usuario] = await db
    .select({ nome: usuariosPerfis.nome })
    .from(usuariosPerfis)
    .where(eq(usuariosPerfis.id, usuarioId))
    .limit(1);
  if (!usuario) return null;

  const { token, tokenHash } = gerarTokenConvite();
  await db
    .update(usuariosPerfis)
    .set({
      tokenConvite: tokenHash,
      tokenExpiraEm: new Date(Date.now() + 48 * 60 * 60 * 1000),
      senhaHash: null,
      status: "convite_pendente",
    })
    .where(eq(usuariosPerfis.id, usuarioId));

  return token;
}

/** Monta o link completo (caminho + token) a partir do token. */
export function linkDefinirSenha(token: string): string {
  return `/definir-senha?token=${encodeURIComponent(token)}`;
}
