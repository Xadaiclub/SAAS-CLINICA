import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { redes, unidades, usuariosPerfis } from "@/db/schema";
import {
  chegouPorHttps,
  redirecionarComSessao,
} from "@/lib/auth/rota";
import {
  gerarHashSenha,
  validarPoliticaSenha,
} from "@/lib/auth/senha";

export const dynamic = "force-dynamic";

const PADRAO_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// P1-6: rate limit best-effort (por instância) — 5 criações por IP por hora.
// Em produção multi-instância, mover o limite para o proxy (relatório §4).
const JANELA_SIGNUP_MS = 60 * 60 * 1000;
const MAX_SIGNUP_POR_IP = 5;
const criacoesPorIp = new Map<string, { contagem: number; janelaAte: number }>();

function registrarCriacao(ip: string): boolean {
  const agora = Date.now();
  const registro = criacoesPorIp.get(ip);
  if (!registro || registro.janelaAte <= agora) {
    criacoesPorIp.set(ip, { contagem: 1, janelaAte: agora + JANELA_SIGNUP_MS });
    return true;
  }
  if (registro.contagem >= MAX_SIGNUP_POR_IP) return false;
  registro.contagem += 1;
  return true;
}

function ipDaRequisicao(request: Request): string {
  const repassado = request.headers.get("x-forwarded-for");
  if (repassado) return repassado.split(",")[0].trim();
  return "local";
}

function erroSignup(mensagem: string) {
  return new NextResponse<null>(null, {
    status: 303,
    headers: {
      Location: `/criar-conta?erro=${encodeURIComponent(mensagem)}`,
      "Cache-Control": "no-store, max-age=0",
    },
  });
}

/**
 * Self-serve signup: cria a rede (clínica) e o usuário admin_rede dela
 * numa transação, já com a senha definida pelo próprio admin — e entra
 * direto na plataforma (cookie de sessão).
 */
export async function POST(request: Request) {
  // P1-6: limite antes de qualquer validação — spam de redes vira custo.
  const ip = ipDaRequisicao(request);
  if (!registrarCriacao(ip)) {
    return erroSignup(
      "Muitas clínicas criadas deste endereço. Tente de novo mais tarde; se for legítimo, fale com o suporte.",
    );
  }

  const formulario = await request.formData().catch(() => null);
  if (!formulario) {
    return erroSignup("Não recebemos o formulário. Tente de novo.");
  }

  const nomeClinica = String(formulario.get("nomeClinica") ?? "").trim();
  const slug = String(formulario.get("slug") ?? "").trim().toLowerCase();
  const endereco = String(formulario.get("endereco") ?? "").trim();
  const cidade = String(formulario.get("cidade") ?? "").trim();
  const uf = String(formulario.get("uf") ?? "").trim().toUpperCase();
  const adminNome = String(formulario.get("adminNome") ?? "").trim();
  const adminEmail = String(formulario.get("adminEmail") ?? "").trim().toLowerCase();
  const senha = String(formulario.get("senha") ?? "");
  const confirmar = String(formulario.get("confirmarSenha") ?? "");

  if (nomeClinica.length < 3) {
    return erroSignup("Escreva o nome da clínica (mínimo de 3 letras).");
  }
  if (!PADRAO_SLUG.test(slug)) {
    return erroSignup(
      "Slug inválido — use minúsculas, números e hífens (ex.: vida-nova).",
    );
  }
  if (endereco.length < 5) {
    return erroSignup("Escreva o endereço da unidade principal.");
  }
  if (cidade.length < 2) {
    return erroSignup("Escreva a cidade da unidade principal.");
  }
  if (!/^[A-Z]{2}$/.test(uf)) {
    return erroSignup("Informe a UF com 2 letras (ex.: SP).");
  }
  if (adminNome.length < 3) {
    return erroSignup("Escreva o seu nome (mínimo de 3 letras).");
  }
  if (!adminEmail.includes("@")) {
    return erroSignup("Informe um e-mail válido para o acesso.");
  }
  const erroPolitica = validarPoliticaSenha(senha);
  if (erroPolitica) return erroSignup(erroPolitica);
  if (senha !== confirmar) {
    return erroSignup("As senhas não conferem.");
  }

  const [slugEmUso] = await db
    .select({ id: redes.id })
    .from(redes)
    .where(eq(redes.slug, slug))
    .limit(1);
  if (slugEmUso) {
    return erroSignup("Já existe uma clínica com esse slug.");
  }

  const [emailEmUso] = await db
    .select({ id: usuariosPerfis.id })
    .from(usuariosPerfis)
    .where(eq(usuariosPerfis.email, adminEmail))
    .limit(1);
  if (emailEmUso) {
    return erroSignup(
      "Já existe uma conta com este e-mail — entre pela tela de login.",
    );
  }

  const senhaHash = await gerarHashSenha(senha);

  try {
    const [usuario] = await db.transaction(async (tx) => {
      const [rede] = await tx
        .insert(redes)
        .values({ nome: nomeClinica, slug })
        .returning({ id: redes.id });

      // A primeira unidade nasce com a conta — sem ela, o admin não
      // convida funcionários (criarUsuario exige unidadeId).
      const [unidade] = await tx
        .insert(unidades)
        .values({
          redeId: rede.id,
          nome: `${nomeClinica} — Sede`,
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
          status: "ativo",
          senhaHash,
        })
        .returning({ id: usuariosPerfis.id, nome: usuariosPerfis.nome });

      return [novoUsuario] as const;
    });

    return redirecionarComSessao(
      "/inicio",
      usuario.id,
      chegouPorHttps(request),
    );
  } catch {
    return erroSignup(
      "Não conseguimos criar a clínica agora. Tente de novo em alguns segundos.",
    );
  }
}
