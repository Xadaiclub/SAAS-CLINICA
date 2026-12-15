import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { redes, unidades, usuariosPerfis } from "@/db/schema";
import {
  can,
  type Acao,
  type Perfil,
} from "@/lib/permissions";
import {
  COOKIE_SESSAO,
  lerTokenSessao,
  type ClaimsSessao,
} from "@/lib/auth/session";

export type Sessao = {
  id: string;
  nome: string;
  email: string;
  perfil: Perfil;
  redeId: string;
  redeNome: string;
  unidadeId: string | null;
  unidadeNome: string | null;
  profissionalId: string | null;
  telefone: string | null;
  avisosEmail: boolean;
  avisosWhatsapp: boolean;
};

/** Sessão resolvida no servidor, memoizada por request. */
export const getSessao = cache(async (): Promise<Sessao | null> => {
  const store = await cookies();
  const claims: ClaimsSessao | null = await lerTokenSessao(
    store.get(COOKIE_SESSAO)?.value,
  );
  if (!claims) return null;

  const [linha] = await db
    .select({
      id: usuariosPerfis.id,
      nome: usuariosPerfis.nome,
      email: usuariosPerfis.email,
      perfil: usuariosPerfis.perfil,
      status: usuariosPerfis.status,
      profissionalId: usuariosPerfis.profissionalId,
      telefone: usuariosPerfis.telefone,
      avisosEmail: usuariosPerfis.avisosEmail,
      avisosWhatsapp: usuariosPerfis.avisosWhatsapp,
      redeId: redes.id,
      redeNome: redes.nome,
      unidadeId: unidades.id,
      unidadeNome: unidades.nome,
    })
    .from(usuariosPerfis)
    .innerJoin(redes, eq(redes.id, usuariosPerfis.redeId))
    .leftJoin(unidades, eq(unidades.id, usuariosPerfis.unidadeId))
    .where(eq(usuariosPerfis.id, claims.sub))
    .limit(1);

  if (!linha || linha.status === "inativo") return null;

  return {
    id: linha.id,
    nome: linha.nome,
    email: linha.email,
    perfil: linha.perfil,
    redeId: linha.redeId,
    redeNome: linha.redeNome,
    unidadeId: linha.unidadeId ?? null,
    unidadeNome: linha.unidadeNome ?? null,
    profissionalId: linha.profissionalId ?? null,
    telefone: linha.telefone ?? null,
    avisosEmail: linha.avisosEmail,
    avisosWhatsapp: linha.avisosWhatsapp,
  };
});

/** Para páginas: sem sessão → volta para o login. */
export async function exigirSessao(): Promise<Sessao> {
  const sessao = await getSessao();
  if (!sessao) redirect("/login");
  return sessao;
}

/**
 * Para páginas: sem permissão → tela amigável de acesso restrito.
 * (O menu já esconde o item; aqui é a segunda barreira.)
 */
export async function exigirPermissao(acao: Acao): Promise<Sessao> {
  const sessao = await exigirSessao();
  if (!can(sessao, acao)) redirect("/sem-acesso");
  return sessao;
}

/** Para Server Actions: erro tratável em vez de redirecionar. */
export type ResultadoAutorizacao =
  | { ok: true; sessao: Sessao }
  | { ok: false; erro: string };

export async function autorizarAcao(acao: Acao): Promise<ResultadoAutorizacao> {
  const sessao = await getSessao();
  if (!sessao)
    return { ok: false, erro: "Sua sessão expirou. Entre novamente." };
  if (!can(sessao, acao))
    return {
      ok: false,
      erro: "Você não tem permissão para esta ação.",
    };
  return { ok: true, sessao };
}

/**
 * Escopo de leitura do perfil:
 * admin_rede enxerga a rede inteira, os demais ficam na própria unidade.
 */
export function escopoUnidade(sessao: Sessao): string | null {
  return sessao.perfil === "admin_rede" ? null : sessao.unidadeId;
}
