"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/db";
import { profissionais } from "@/db/schema";
import { campo, erro, ok, opcional } from "@/lib/actions/helpers";
import type { EstadoAcao } from "@/components/ui/form-dialog";
import { autorizarAcao } from "@/lib/auth/server";

export async function criarProfissional(
  _estado: EstadoAcao,
  formData: FormData,
): Promise<EstadoAcao> {
  const autorizacao = await autorizarAcao("profissionais.criar");
  if (!autorizacao.ok) return erro(autorizacao.erro);
  const sessao = autorizacao.sessao;

  const unidadeId =
    sessao.perfil === "admin_rede"
      ? campo(formData, "unidadeId")
      : (sessao.unidadeId ?? "");
  const nome = campo(formData, "nome");
  const especialidade = campo(formData, "especialidade");

  if (!unidadeId) return erro("Escolha a unidade do profissional.");
  if (nome.length < 3) return erro("Escreva o nome completo do profissional.");
  if (!especialidade) return erro("Informe a especialidade principal.");

  await db.insert(profissionais).values({
    redeId: sessao.redeId,
    unidadeId,
    nome,
    especialidade,
    conselhoRegistro: opcional(formData, "conselho"),
    telefone: opcional(formData, "telefone"),
  });

  revalidatePath("/profissionais");
  revalidatePath("/inicio");
  return ok(`${nome} entra na equipe da unidade.`);
}
