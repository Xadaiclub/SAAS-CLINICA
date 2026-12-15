"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { profissionais, unidades, usuariosPerfis } from "@/db/schema";
import { campo, erro, ok, opcional } from "@/lib/actions/helpers";
import type { EstadoAcao } from "@/components/ui/form-dialog";
import { autorizarAcao } from "@/lib/auth/server";
import { gerarTokenParaUsuario, linkDefinirSenha } from "@/lib/auth/convite";
import type { Perfil } from "@/lib/permissions";

const PERFIS_VALIDOS: Perfil[] = [
  "admin_rede",
  "gestor_unidade",
  "medico",
  "recepcao",
];

export async function criarUsuario(
  _estado: EstadoAcao,
  formData: FormData,
): Promise<EstadoAcao> {
  const autorizacao = await autorizarAcao("usuarios.criar");
  if (!autorizacao.ok) return erro(autorizacao.erro);
  const sessao = autorizacao.sessao;

  const nome = campo(formData, "nome");
  const email = campo(formData, "email").toLowerCase();
  const perfil = campo(formData, "perfil") as Perfil;
  const unidadeId =
    sessao.perfil === "admin_rede"
      ? campo(formData, "unidadeId")
      : sessao.unidadeId;

  if (nome.length < 3) return erro("Escreva o nome da pessoa.");
  if (!email.includes("@")) return erro("Informe um e-mail válido.");
  if (!PERFIS_VALIDOS.includes(perfil))
    return erro("Escolha o perfil de acesso.");
  if (sessao.perfil === "gestor_unidade" && perfil === "admin_rede") {
    return erro("O gestor da unidade não cria administradores da rede.");
  }
  if (!unidadeId && perfil !== "admin_rede") {
    return erro("Escolha a unidade em que essa pessoa vai trabalhar.");
  }
  if (perfil === "medico" && !unidadeId) {
    return erro("Escolha a unidade em que o profissional vai trabalhar.");
  }

  const [existente] = await db
    .select({ id: usuariosPerfis.id })
    .from(usuariosPerfis)
    .where(eq(usuariosPerfis.email, email))
    .limit(1);
  if (existente) return erro("Já existe uma conta com este e-mail.");

  // Atômico: profissional e usuário nascem juntos — sem isso, um falha
  // isolada deixava médico SEM vínculo de profissional (500 em /pacientes).
  const novoUsuario = await db.transaction(async (tx) => {
    let profissionalId: string | null = null;
    if (perfil === "medico") {
      const [novoProfissional] = await tx
        .insert(profissionais)
        .values({
          redeId: sessao.redeId,
          // O guard acima garante unidadeId para médico; o cast é seguro e
          // necessário porque o estreitamento não atravessa esta closure.
          unidadeId: unidadeId as string,
          nome,
          especialidade: campo(formData, "especialidade") || "Clínico geral",
          conselhoRegistro: opcional(formData, "conselho"),
          telefone: opcional(formData, "telefone"),
        })
        .returning({ id: profissionais.id });
      profissionalId = novoProfissional?.id ?? null;
    }

    const [usuario] = await tx
      .insert(usuariosPerfis)
      .values({
        redeId: sessao.redeId,
        unidadeId: unidadeId ?? null,
        profissionalId,
        nome,
        email,
        perfil,
        status: "convite_pendente",
        telefone: opcional(formData, "telefone"),
      })
      .returning({ id: usuariosPerfis.id });

    return usuario;
  });

  const token = await gerarTokenParaUsuario(novoUsuario.id);
  const link = token ? linkDefinirSenha(token) : null;

  revalidatePath("/usuarios");
  return ok(
    link
      ? `Convite criado para ${email}. Link para definir a senha (válido 48 h): ${link} — envie para a pessoa.`
      : `Convite preparado para ${email}.`,
  );
}


