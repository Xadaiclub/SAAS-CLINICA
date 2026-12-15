"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/db";
import { pacientes } from "@/db/schema";
import { campo, erro, ok, opcional } from "@/lib/actions/helpers";
import type { EstadoAcao } from "@/components/ui/form-dialog";
import { autorizarAcao } from "@/lib/auth/server";

export async function criarPaciente(
  _estado: EstadoAcao,
  formData: FormData,
): Promise<EstadoAcao> {
  const autorizacao = await autorizarAcao("pacientes.criar");
  if (!autorizacao.ok) return erro(autorizacao.erro);
  const sessao = autorizacao.sessao;

  const unidadeId =
    sessao.perfil === "admin_rede"
      ? campo(formData, "unidadeId")
      : (sessao.unidadeId ?? "");
  const nome = campo(formData, "nome");
  const cpf = campo(formData, "cpf").replace(/\D/g, "");

  if (!unidadeId) return erro("Escolha a unidade do cadastro.");
  if (nome.length < 3) return erro("Escreva o nome completo do paciente.");
  if (cpf.length !== 11) return erro("O CPF precisa ter 11 números.");

  await db.insert(pacientes).values({
    redeId: sessao.redeId,
    unidadeId,
    nome,
    cpf,
    telefone: opcional(formData, "telefone"),
    email: opcional(formData, "email"),
    dataNascimento: opcional(formData, "dataNascimento"),
    convenio: opcional(formData, "convenio") ?? "Particular",
  });

  revalidatePath("/pacientes");
  revalidatePath("/inicio");
  return ok(`${nome} entrou na lista da unidade.`);
}
