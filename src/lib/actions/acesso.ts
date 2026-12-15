"use server";

import { revalidatePath } from "next/cache";
import { and, eq, gt } from "drizzle-orm";

import { db } from "@/db";
import { usuariosPerfis } from "@/db/schema";
import { campo, erro, ok } from "@/lib/actions/helpers";
import type { EstadoAcao } from "@/components/ui/form-dialog";
import { autorizarAcao } from "@/lib/auth/server";
import { ehDonoDoSaas } from "@/lib/auth/dono";
import {
  gerarHashSenha,
  SHA256,
  validarPoliticaSenha,
} from "@/lib/auth/senha";
import {
  gerarTokenParaUsuario,
  linkDefinirSenha,
} from "@/lib/auth/convite";

/**
 * Define a senha de um acesso pelo token do convite/redefinição (rota
 * pública — o token é a credencial da operação). Ativa o status e invalida
 * o token após o uso.
 */
export async function definirSenhaComConvite(
  _estado: EstadoAcao,
  formData: FormData,
): Promise<EstadoAcao> {
  const token = campo(formData, "token");
  const senha = campo(formData, "senha");

  const erroPolitica = validarPoliticaSenha(senha);
  if (erroPolitica) return erro(erroPolitica);

  const tokenHash = SHA256(token);
  const [usuario] = await db
    .select({
      id: usuariosPerfis.id,
      nome: usuariosPerfis.nome,
      expiraEm: usuariosPerfis.tokenExpiraEm,
    })
    .from(usuariosPerfis)
    .where(
      and(
        eq(usuariosPerfis.tokenConvite, tokenHash),
        gt(usuariosPerfis.tokenExpiraEm, new Date()),
      ),
    )
    .limit(1);

  if (!usuario) {
    return erro(
      "Este link é inválido ou expirou. Peça um novo link de acesso à clínica.",
    );
  }

  const hash = await gerarHashSenha(senha);
  await db
    .update(usuariosPerfis)
    .set({
      senhaHash: hash,
      tokenConvite: null,
      tokenExpiraEm: null,
      status: "ativo",
    })
    .where(eq(usuariosPerfis.id, usuario.id));

  revalidatePath("/login");
  return ok(
    `Senha definida para ${usuario.nome}! Use o e-mail e esta senha em /login.`,
  );
}

/**
 * Gera um novo link de acesso (redefinição) para um usuário da mesma rede —
 * gated por `usuarios.criar` (admin/gestor, mesmos perfis que convidam).
 * Limpa a senha atual: a pessoa define uma nova pelo link.
 */
export async function gerarLinkAcesso(
  _estado: EstadoAcao,
  formData: FormData,
): Promise<EstadoAcao> {
  const autorizacao = await autorizarAcao("usuarios.criar");
  if (!autorizacao.ok) return erro(autorizacao.erro);
  const sessao = autorizacao.sessao;

  const usuarioId = campo(formData, "usuarioId");
  if (!usuarioId) return erro("Usuário não identificado.");

  const [usuario] = await db
    .select({
      id: usuariosPerfis.id,
      nome: usuariosPerfis.nome,
      redeId: usuariosPerfis.redeId,
      unidadeId: usuariosPerfis.unidadeId,
      perfil: usuariosPerfis.perfil,
    })
    .from(usuariosPerfis)
    .where(
      and(
        eq(usuariosPerfis.id, usuarioId),
        eq(usuariosPerfis.redeId, sessao.redeId),
      ),
    )
    .limit(1);

  if (!usuario) return erro("Usuário não encontrado na sua rede.");
  // Gestor só redefine acesso de quem está na própria unidade.
  if (
    sessao.perfil === "gestor_unidade" &&
    usuario.unidadeId !== sessao.unidadeId
  ) {
    return erro("Este usuário não está na sua unidade.");
  }
  if (usuario.perfil === "admin_rede" && sessao.perfil !== "admin_rede") {
    return erro("Apenas o administrador da rede redefine acesso de admins.");
  }

  const token = await gerarTokenParaUsuario(usuario.id);
  if (!token) return erro("Não foi possível gerar o link. Tente novamente.");

  revalidatePath("/usuarios");
  return ok(
    `Link de acesso para ${usuario.nome} (válido por 48 horas): ${linkDefinirSenha(token)} — envie para a pessoa.`,
  );
}
