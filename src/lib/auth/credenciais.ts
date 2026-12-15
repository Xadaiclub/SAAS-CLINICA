import { eq } from "drizzle-orm";

import { db } from "@/db";
import { usuariosPerfis } from "@/db/schema";
import { garantirDadosDeExemplo } from "@/lib/auth/seed";
import { conferirSenha } from "@/lib/auth/senha";
import { emModoDemo } from "@/lib/auth/demo";

const SENHA_PADRAO_HASH = process.env.SENHA_DEMO_HASH || "";

// Rate limit best-effort (por instância): 5 falhas por e-mail → 15 min.
// Em produção multi-instância, mover o limite para o proxy (relatório §4).
const JANELA_MS = 15 * 60 * 1000;
const MAX_TENTATIVAS = 5;
const tentativasPorEmail = new Map<
  string,
  { contagem: number; bloqueadoAte: number }
>();

function registrarFalha(email: string): number {
  const registro =
    tentativasPorEmail.get(email) ?? { contagem: 0, bloqueadoAte: 0 };
  registro.contagem += 1;
  let minutos = 0;
  if (registro.contagem >= MAX_TENTATIVAS) {
    registro.bloqueadoAte = Date.now() + JANELA_MS;
    registro.contagem = 0;
    minutos = Math.ceil(JANELA_MS / 60000);
  }
  tentativasPorEmail.set(email, registro);
  return minutos;
}

function limparTentativas(email: string) {
  tentativasPorEmail.delete(email);
}

async function sha256(texto: string): Promise<string> {
  const bytes = new TextEncoder().encode(texto);
  const resumo = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(resumo))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export type Credencial = {
  email: string;
  senha: string;
};

export type ResultadoCredencial =
  | { ok: true; usuarioId: string; nome: string }
  | { ok: false; erro: string };

/**
 * Valida o acesso sem tocar em cookies nem redirecionar — assim o mesmo
 * código serve ao formulário de login e às contas de exemplo.
 */
export async function autenticar({
  email,
  senha,
}: Credencial): Promise<ResultadoCredencial> {
  const emailLimpo = email.trim().toLowerCase();
  const senhaLimpa = senha ?? "";

  if (!emailLimpo || !senhaLimpa) {
    return { ok: false, erro: "Informe e-mail e senha para entrar." };
  }

  // Rate limit: bloqueio antes de qualquer consulta ao banco.
  const registro = tentativasPorEmail.get(emailLimpo);
  if (registro && registro.bloqueadoAte > Date.now()) {
    const minutos = Math.ceil((registro.bloqueadoAte - Date.now()) / 60000);
    return {
      ok: false,
      erro: `Muitas tentativas para este e-mail. Tente de novo em ${minutos} minuto(s).`,
    };
  }

  try {
    // Banco novo: cria as unidades e as contas de exemplo na primeira visita.
    await garantirDadosDeExemplo();
  } catch (erro) {
    console.error("[auth] não conseguiu preparar os dados de exemplo:", erro);
    return {
      ok: false,
      erro:
        "O banco da clínica não respondeu. Recarregue a página e tente de novo; se persistir, avise o gestor da unidade.",
    };
  }

  let usuario;
  try {
    [usuario] = await db
      .select()
      .from(usuariosPerfis)
      .where(eq(usuariosPerfis.email, emailLimpo))
      .limit(1);
  } catch (erro) {
    console.error("[auth] consulta falhou:", erro);
    return {
      ok: false,
      erro:
        "Não conseguimos consultar o cadastro agora. Tente novamente em alguns segundos.",
    };
  }

  if (!usuario || usuario.status === "inativo") {
    registrarFalha(emailLimpo);
    return {
      ok: false,
      erro:
        "Não encontramos uma conta com este e-mail. Confira a escrita ou peça um novo acesso ao gestor.",
    };
  }

  // Senha real definida para este usuário → verifica o hash dele.
  if (usuario.senhaHash) {
    const senhaOk = await conferirSenha(senhaLimpa, usuario.senhaHash);
    if (!senhaOk) {
      registrarFalha(emailLimpo);
      return { ok: false, erro: "Senha incorreta. Tente novamente." };
    }
    limparTentativas(emailLimpo);
    return { ok: true, usuarioId: usuario.id, nome: usuario.nome };
  }

  // Sem senha definida: só entra em MODO_DEMO com a senha compartilhada
  // (contas de exemplo) — em produção, orientar o fluxo do convite.
  if (emModoDemo() && SENHA_PADRAO_HASH) {
    const hash = await sha256(senhaLimpa);
    if (hash !== SENHA_PADRAO_HASH) {
      registrarFalha(emailLimpo);
      return { ok: false, erro: "Senha incorreta. Tente novamente." };
    }
    limparTentativas(emailLimpo);
    return { ok: true, usuarioId: usuario.id, nome: usuario.nome };
  }

  registrarFalha(emailLimpo);
  if (usuario.status === "convite_pendente") {
    return {
      ok: false,
      erro:
        "Este acesso ainda está aguardando a definição de senha — use o link que você recebeu da clínica.",
    };
  }
  return {
    ok: false,
    erro:
      "Este acesso não tem senha definida. Peça um link de acesso ao gestor da sua unidade.",
  };
}
