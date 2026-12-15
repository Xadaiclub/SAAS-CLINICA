"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/db";
import { unidades } from "@/db/schema";
import { campo, erro, ok, opcional } from "@/lib/actions/helpers";
import type { EstadoAcao } from "@/components/ui/form-dialog";
import { autorizarAcao } from "@/lib/auth/server";

export async function criarUnidade(
  _estado: EstadoAcao,
  formData: FormData,
): Promise<EstadoAcao> {
  const autorizacao = await autorizarAcao("unidades.criar");
  if (!autorizacao.ok) return erro(autorizacao.erro);
  const sessao = autorizacao.sessao;

  const nome = campo(formData, "nome");
  const cidade = campo(formData, "cidade");
  const uf = campo(formData, "uf").toUpperCase();

  if (nome.length < 3) return erro("Dê um nome para a unidade.");
  if (!cidade) return erro("Informe a cidade da unidade.");
  if (uf.length !== 2) return erro("Informe a sigla do estado, ex.: SP.");

  await db.insert(unidades).values({
    redeId: sessao.redeId,
    nome,
    cidade,
    uf,
    endereco: campo(formData, "endereco") || "—",
    telefone: opcional(formData, "telefone"),
    status: "implantacao",
  });

  revalidatePath("/unidades");
  revalidatePath("/inicio");
  return ok(`${nome} criada. Agora cadastre os usuários do time.`);
}
