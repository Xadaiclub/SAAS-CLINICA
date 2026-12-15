"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { usuariosPerfis } from "@/db/schema";
import { campo, erro, ok, opcional } from "@/lib/actions/helpers";
import type { EstadoAcao } from "@/components/ui/form-dialog";
import { autorizarAcao, getSessao } from "@/lib/auth/server";
import {
  conferirSenha,
  gerarHashSenha,
  validarPoliticaSenha,
} from "@/lib/auth/senha";

export async function salvarConta(
  _estado: EstadoAcao,
  formData: FormData,
): Promise<EstadoAcao> {
  const autorizacao = await autorizarAcao("configuracoes.editar");
  if (!autorizacao.ok) return erro(autorizacao.erro);
  const sessao = autorizacao.sessao;

  const nome = campo(formData, "nome");
  if (nome.length < 3) return erro("Escreva seu nome completo.");

  await db
    .update(usuariosPerfis)
    .set({
      nome,
      telefone: opcional(formData, "telefone"),
      avisosEmail: formData.get("avisosEmail") === "on",
      avisosWhatsapp: formData.get("avisosWhatsapp") === "on",
    })
    .where(eq(usuariosPerfis.id, sessao.id));

  revalidatePath("/configuracoes");
  revalidatePath("/", "layout");
  return ok("Preferências salvas.");
}

/**
 * Troca de senha do próprio usuário (logado). Exige a senha atual quando a
 * conta já tem hash; contas demo sem hash definem a primeira senha sem
 * prova (MODO_DEMO). Limpa qualquer token de convite pendente.
 */
export async function alterarSenha(
  _estado: EstadoAcao,
  formData: FormData,
): Promise<EstadoAcao> {
  const sessao = await getSessao();
  if (!sessao) return erro("Sua sessão expirou. Entre novamente.");

  const senhaAtual = campo(formData, "senhaAtual");
  const novaSenha = campo(formData, "novaSenha");

  const erroPolitica = validarPoliticaSenha(novaSenha);
  if (erroPolitica) return erro(erroPolitica);

  const [usuario] = await db
    .select({ senhaHash: usuariosPerfis.senhaHash })
    .from(usuariosPerfis)
    .where(eq(usuariosPerfis.id, sessao.id))
    .limit(1);
  if (!usuario) return erro("Usuário não encontrado.");

  if (usuario.senhaHash) {
    const atualOk = await conferirSenha(senhaAtual, usuario.senhaHash);
    if (!atualOk) return erro("A senha atual está incorreta.");
  }

  const hash = await gerarHashSenha(novaSenha);
  await db
    .update(usuariosPerfis)
    .set({ senhaHash: hash, tokenConvite: null, tokenExpiraEm: null })
    .where(eq(usuariosPerfis.id, sessao.id));

  revalidatePath("/configuracoes");
  return ok("Senha alterada. Use a nova senha no próximo login.");
}
