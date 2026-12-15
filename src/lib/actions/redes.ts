"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { redes, unidades, usuariosPerfis } from "@/db/schema";
import { campo, erro, ok } from "@/lib/actions/helpers";
import type { EstadoAcao } from "@/components/ui/form-dialog";
import { autorizarAcao } from "@/lib/auth/server";
import { ehDonoDoSaas } from "@/lib/auth/dono";
import { gerarTokenParaUsuario, linkDefinirSenha } from "@/lib/auth/convite";

const PADRAO_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Provisiona uma nova clínica (rede + admin inicial) — back-office do dono
 * do SaaS. Transação: rede e admin nascem juntos (nunca rede órfã sem
 * admin). O admin entra em /login no primeiro acesso e self-serva
 * unidades, funcionários e pacientes dentro da própria rede.
 */
export async function criarRede(
  _estado: EstadoAcao,
  formData: FormData,
): Promise<EstadoAcao> {
  const autorizacao = await autorizarAcao("redes.provisionar");
  if (!autorizacao.ok) return erro(autorizacao.erro);
  const sessao = autorizacao.sessao;
  if (!ehDonoDoSaas(sessao.email)) {
    return erro("Apenas o dono do SaaS provisiona novas clínicas.");
  }

  const nome = campo(formData, "nome");
  const slug = campo(formData, "slug").toLowerCase();
  const endereco = campo(formData, "endereco");
  const cidade = campo(formData, "cidade");
  const uf = campo(formData, "uf").toUpperCase();
  const adminNome = campo(formData, "adminNome");
  const adminEmail = campo(formData, "adminEmail").toLowerCase();

  if (nome.length < 3) {
    return erro("Escreva o nome da clínica (mínimo de 3 letras).");
  }
  if (!PADRAO_SLUG.test(slug)) {
    return erro(
      "Slug inválido — use minúsculas, números e hífens (ex.: santa-clara).",
    );
  }
  if (endereco.length < 5) {
    return erro("Escreva o endereço da unidade principal.");
  }
  if (cidade.length < 2) {
    return erro("Escreva a cidade da unidade principal.");
  }
  if (!/^[A-Z]{2}$/.test(uf)) {
    return erro("Informe a UF com 2 letras (ex.: SP).");
  }
  if (adminNome.length < 3) {
    return erro("Escreva o nome do admin da clínica.");
  }
  if (!adminEmail.includes("@")) {
    return erro("Informe um e-mail válido para o admin.");
  }

  const [slugEmUso] = await db
    .select({ id: redes.id })
    .from(redes)
    .where(eq(redes.slug, slug))
    .limit(1);
  if (slugEmUso) {
    return erro("Já existe uma clínica com esse slug.");
  }

  const [emailEmUso] = await db
    .select({ id: usuariosPerfis.id })
    .from(usuariosPerfis)
    .where(eq(usuariosPerfis.email, adminEmail))
    .limit(1);
  if (emailEmUso) {
    return erro("Já existe uma conta com este e-mail.");
  }

  const link = await db.transaction(async (tx) => {
    const [rede] = await tx
      .insert(redes)
      .values({ nome, slug })
      .returning({ id: redes.id });

    // A primeira unidade nasce com a clínica — sem ela o admin não convida
    // funcionários (criarUsuario exige unidadeId).
    const [unidade] = await tx
      .insert(unidades)
      .values({
        redeId: rede.id,
        nome: `${nome} — Sede`,
        cidade,
        uf,
        endereco,
      })
      .returning({ id: unidades.id });

    const [novoUsuario] = await tx
      .insert(usuariosPerfis)
      .values({
        redeId: rede.id,
        unidadeId: unidade.id,
        nome: adminNome,
        email: adminEmail,
        perfil: "admin_rede",
        status: "convite_pendente",
      })
      .returning({ id: usuariosPerfis.id });

    const token = await gerarTokenParaUsuario(novoUsuario.id);
    if (!token) {
      throw new Error("Falha ao gerar o token de acesso do admin.");
    }
    return linkDefinirSenha(token);
  });

  revalidatePath("/redes");
  return ok(
    `Clínica "${nome}" criada. Link para o admin ${adminEmail} definir a senha (válido 48 h): ${link} — envie para a pessoa.`,
  );
}
