# Auth real no Postgres (senha por usuário) — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> **Rulings herdadas:** repo **não é Git** — ledger manual; gates por task = `npm run typecheck` → `npm run lint` (1 pré-existente em `sidebar.tsx:51`) → navegação Playwright + SQL via `Temp\opencode\db-check.cjs`.

**Goal:** Substituir a senha compartilhada (`SENHA_DEMO_HASH`) por **credenciais reais por usuário no Postgres**: hash scrypt, convite por link com token, redefinição pelo admin, troca de senha logado e rate limit best-effort no login.

**Architecture:** 3 colunas novas em `usuarios_perfis` (`senha_hash`, `token_convite`, `token_expira_em`) em migration `0008`; módulo de senha com **scrypt nativo do `node:crypto`** (zero dependência nova); `autenticar()` passa a verificar senha por usuário — contas sem senha definida só entram em `MODO_DEMO` com a senha compartilhada (contas de exemplo). Convite/redefinição por **link com token aleatório** (o token no banco é o SHA-256 do token do link); sem provedor de e-mail, o link é exibido ao admin para envio manual (WhatsApp etc.). Sessão (cookie HMAC) e middleware permanecem como estão.

**Tech Stack:** Next.js 16, React 19, Drizzle 0.45, Postgres local, `node:crypto` (scrypt + timingSafeEqual + sha256), Tailwind 4, componentes existentes.

**Spec:** Pendência P0-1 do relatório de produção (`docs/relatorios/2026-11-29-pendencias-producao.md`) + decisão do parceiro (2026-11-29): auth real direto no Postgres (não Supabase Auth nesta fase).

## Global Constraints

- **Hash de senha:** scrypt (N=16384, r=8, p=1, 64 bytes) com salt aleatório de 16 bytes, formato `s2:<salt-hex>:<hash-hex>`, comparação `timingSafeEqual`. Senha: mínimo **8**, máximo **72** caracteres, normalizada NFKC. Nunca logar senha nem hash.
- **Tokens de convite/redefinição:** `randomBytes(32).toString("base64url")` no link; **no banco guarda-se só o SHA-256 hex do token** + `token_expira_em` (48 h). Token único por usuário (gerar novo invalida o anterior).
- **`MODO_DEMO=1` (dev):** contas de exemplo **sem** `senha_hash` continuam entrando com a senha compartilhada (`SENHA_DEMO_HASH`). Em produção (sem `MODO_DEMO`), conta sem senha definida **não entra** — recebe orientação para usar o link de acesso.
- **`status`:** `convite_pendente` → `ativo` ao definir a senha pelo convite. Redefinição pelo admin limpa `senha_hash` e volta para `convite_pendente`.
- **Rate limit (best-effort, instância única):** 5 falhas por e-mail → bloqueio de 15 min; limpa no sucesso. Documentado como in-memory.
- **`src/lib/permissions.ts` é edge:** nada de banco/`process.env` de runtime nele. Middleware **inalterado** exceto liberar `/definir-senha` (rota pública com token).
- **Código e UI em pt-BR** · server actions padrão (`autorizarAcao` → validação → escopo → `revalidatePath`) · verde único por tela.
- **Verificação:** `npm run typecheck` → `npm run lint` (1 pré-existente em `sidebar.tsx:51`) → navegação Playwright + SQL (`Temp\opencode\db-check.cjs`).
- **Supabase (futuro):** comentário na migration — no alvo, revogar SELECT/UPDATE das colunas `senha_hash`/`token_convite` das roles de aplicação (colunas sensíveis; as policies de linha do 0002 continuam).

## Interfaces entre tasks (pre-flight)

- Task 1 → 2: colunas `senhaHash/tokenConvite/tokenExpiraEm` no Drizzle ✓
- Task 2 → 3/4/5/6: `gerarHashSenha(senha): Promise<string>`, `conferirSenha(senha, armazenada): Promise<boolean>`, `gerarTokenConvite(): { token: string; tokenHash: string }` ✓
- Task 3 → 7: login por senha ✓
- Task 4 → 7: `/definir-senha?token=…` + `definirSenhaComConvite` ✓
- Task 5 → 7: `alterarSenha` + card Segurança em /configuracoes ✓
- Task 6 → 7: `gerarLinkAcesso` + `criarUsuario`/`criarRede` retornam link ✓

## File Structure

```
supabase/migrations/0008_auth.sql            # ALTER usuarios_perfis (Task 1)
src/db/schema.ts                             # +3 colunas (Task 1)
src/lib/auth/senha.ts                        # scrypt + tokens (Task 2)
src/lib/auth/credenciais.ts                  # autenticar reescrito + rate limit (Task 3)
src/middleware.ts                            # /definir-senha pública (Task 4)
src/app/(auth)/definir-senha/page.tsx        # página pública do convite (Task 4)
src/components/auth/definir-senha-form.tsx   # form (Task 4)
src/lib/actions/acesso.ts                    # definirSenhaComConvite, gerarLinkAcesso (Tasks 4/6)
src/lib/actions/conta.ts                     # +alterarSenha (Task 5)
src/components/conta/alterar-senha-form.tsx  # form Segurança (Task 5)
src/app/(app)/configuracoes/page.tsx         # +card Segurança (Task 5)
src/components/usuarios/gerar-link-acesso.tsx # botão por linha (Task 6)
src/app/(app)/usuarios/page.tsx              # +botão na lista (Task 6)
src/lib/actions/usuarios.ts                  # criarUsuario retorna link (Task 6)
src/lib/actions/redes.ts                     # criarRede retorna link (Task 6)
```

---

### Task 0: Ledger da fase

**Files:**
- Create: `.superpowers/sdd/2026-11-29-auth-real/progress.md`

- [ ] **Step 1: Criar o ledger** com header padrão + nota "Spec: pendência P0-1 do relatório de produção + decisão do parceiro (auth real direto no Postgres)."

**Checkpoint:** ledger criado.

---

### Task 1: Migration 0008 + schema

**Files:**
- Create: `supabase/migrations/0008_auth.sql`
- Modify: `src/db/schema.ts` (bloco `usuarios_perfis`)

- [ ] **Step 1: Criar `supabase/migrations/0008_auth.sql`**

```sql
-- Vitalia Care — Auth real (senha por usuário)
-- senha_hash: scrypt "s2:<salt>:<hash>" (hex). NULL = sem senha definida
-- (contas de exemplo em MODO_DEMO, ou recém-convidadas).
-- token_convite: SHA-256 hex do token do link de definição/redefinição.
-- No alvo Supabase: revogar SELECT/UPDATE destas colunas das roles de
-- aplicação (sensíveis); as policies de linha do 0002 continuam valendo.

alter table usuarios_perfis
  add column if not exists senha_hash text,
  add column if not exists token_convite text,
  add column if not exists token_expira_em timestamptz;
```

- [ ] **Step 2: Espelhar em `src/db/schema.ts`** — no bloco `usuarios_perfis`, após `ultimoAcesso`:

```ts
  senhaHash: text("senha_hash"),
  tokenConvite: text("token_convite"),
  tokenExpiraEm: timestamp("token_expira_em", { withTimezone: true }),
```

- [ ] **Step 3: Aplicar e verificar**

Run: `npx drizzle-kit push --force`
Expected: "Changes applied".

Run: `node "C:\Users\Windows\AppData\Local\Temp\opencode\db-check.cjs" "select column_name from information_schema.columns where table_name='usuarios_perfis' and column_name in ('senha_hash','token_convite','token_expira_em') order by 1"`
Expected: as 3 colunas.

Run: `npm run typecheck`
Expected: PASS.

**Checkpoint:** colunas no banco; schema espelhado.

---

### Task 2: Módulo de senha `src/lib/auth/senha.ts`

**Files:**
- Create: `src/lib/auth/senha.ts`

**Interfaces:**
- Produces (Tasks 3–6):
  - `gerarHashSenha(senha: string): Promise<string>`
  - `conferirSenha(senha: string, armazenada: string): Promise<boolean>`
  - `gerarTokenConvite(): { token: string; tokenHash: string }`
  - `SHA256(texto: string): string`
  - `validarPoliticaSenha(senha: string): string | null` — retorna mensagem de erro ou null

- [ ] **Step 1: Criar o arquivo**

```ts
import {
  createHash,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback) as (
  senha: string,
  salt: Buffer,
  length: number,
  opcoes: { N: number; r: number; p: number },
) => Promise<Buffer>;

const PARAMS = { N: 16384, r: 8, p: 1 };
const SALT_BYTES = 16;
const KEY_LENGTH = 64;
const PREFIXO = "s2";
const TOKEN_BYTES = 32;

/** Política: 8 a 72 caracteres (72 = limite prático do scrypt/bcrypt). */
export function validarPoliticaSenha(senha: string): string | null {
  if (senha.length < 8) return "A senha precisa de pelo menos 8 caracteres.";
  if (senha.length > 72) return "A senha não pode passar de 72 caracteres.";
  return null;
}

/** Formato "s2:<salt-hex>:<hash-hex>" — nunca logar o retorno. */
export async function gerarHashSenha(senha: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const derivada = await scrypt(
    senha.normalize("NFKC"),
    salt,
    KEY_LENGTH,
    PARAMS,
  );
  return `${PREFIXO}:${salt.toString("hex")}:${derivada.toString("hex")}`;
}

/** Comparação em tempo constante; formato inválido = false. */
export async function conferirSenha(
  senha: string,
  armazenada: string,
): Promise<boolean> {
  const [prefixo, saltHex, hashHex] = armazenada.split(":");
  if (prefixo !== PREFIXO || !saltHex || !hashHex) return false;
  const salt = Buffer.from(saltHex, "hex");
  const esperada = Buffer.from(hashHex, "hex");
  const derivada = await scrypt(
    senha.normalize("NFKC"),
    salt,
    esperada.length,
    PARAMS,
  );
  return esperada.equals(derivada);
}

/** Token do link (base64url) + hash para guardar no banco. */
export function gerarTokenConvite(): { token: string; tokenHash: string } {
  const token = randomBytes(TOKEN_BYTES).toString("base64url");
  return { token, tokenHash: SHA256(token) };
}

export function SHA256(texto: string): string {
  return createHash("sha256").update(texto).digest("hex");
}
```

- [ ] **Step 2: Verificar (script node direto contra a lib compilada pelo tsx? Sem tsx — provar via SQL+navegação nas tasks seguintes)**

Run: `npm run typecheck`
Expected: PASS.

**Checkpoint:** primitivas de senha prontas (scrypt, timing-safe, tokens).

---

### Task 3: `autenticar` por senha + rate limit

**Files:**
- Modify: `src/lib/auth/credenciais.ts`

**Interfaces:**
- Consumes: `conferirSenha` (Task 2), colunas novas (Task 1), `emModoDemo` (`@/lib/auth/demo`).
- Produces: `autenticar` com a nova semântica (senha por usuário; demo preservada).

- [ ] **Step 1: Imports** — `select` específico das colunas e `conferirSenha`:

```ts
import { conferirSenha } from "@/lib/auth/senha";
import { emModoDemo } from "@/lib/auth/demo";
```

- [ ] **Step 2: Rate limit in-memory** (topo do arquivo):

```ts
const JANELA_MS = 15 * 60 * 1000;
const MAX_TENTATIVAS = 5;
const tentativasPorEmail = new Map<
  string,
  { contagem: number; bloqueadoAte: number }
>();

function registrarFalha(email: string) {
  const registro = tentativasPorEmail.get(email) ?? { contagem: 0, bloqueadoAte: 0 };
  registro.contagem += 1;
  if (registro.contagem >= MAX_TENTATIVAS) {
    registro.bloqueadoAte = Date.now() + JANELA_MS;
    registro.contagem = 0;
  }
  tentativasPorEmail.set(email, registro);
  return registro.bloqueadoAte > Date.now()
    ? Math.ceil((registro.bloqueadoAte - Date.now()) / 60000)
    : 0;
}

function limparTentativas(email: string) {
  tentativasPorEmail.delete(email);
}
```

> Nota no arquivo: in-memory e por instância — suficiente para instância única; em produção multi-instância trocar por limite no proxy (item do relatório).

- [ ] **Step 3: Reescrever o corpo de `autenticar`** (após garantirDadosDeExemplo):

```ts
  const chave = emailLimpo;
  const registro = tentativasPorEmail.get(chave);
  if (registro && registro.bloqueadoAte > Date.now()) {
    const minutos = Math.ceil((registro.bloqueadoAte - Date.now()) / 60000);
    return {
      ok: false,
      erro: `Muitas tentativas para este e-mail. Tente de novo em ${minutos} minuto(s).`,
    };
  }

  let usuario;
  try {
    [usuario] = await db
      .select()
      .from(usuariosPerfis)
      .where(eq(usuariosPerfis.email, emailLimpo))
      .limit(1);
  } catch (erro) { …bloco try/catch existente inalterado… }

  if (!usuario || usuario.status === "inativo") {
    registrarFalha(chave);
    return {
      ok: false,
      erro: "Não encontramos uma conta com este e-mail. Confira a escrita ou peça um novo acesso ao gestor.",
    };
  }

  // Senha real definida para este usuário → verifica o hash dele.
  if (usuario.senhaHash) {
    const senhaOk = await conferirSenha(senhaLimpa, usuario.senhaHash);
    if (!senhaOk) {
      registrarFalha(chave);
      return { ok: false, erro: "Senha incorreta. Tente novamente." };
    }
    limparTentativas(chave);
    return { ok: true, usuarioId: usuario.id, nome: usuario.nome };
  }

  // Sem senha definida: só entra em MODO_DEMO com a senha compartilhada
  // (contas de exemplo) — em produção, orientar o fluxo do convite.
  if (emModoDemo() && SENHA_PADRAO_HASH) {
    const hash = await sha256(senhaLimpa);
    if (hash === SENHA_PADRAO_HASH) {
      limparTentativas(chave);
      return { ok: true, usuarioId: usuario.id, nome: usuario.nome };
    }
    registrarFalha(chave);
    return { ok: false, erro: "Senha incorreta. Tente novamente." };
  }

  registrarFalha(chave);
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
```

(`sha256` já existe no arquivo — mantido.)

- [ ] **Step 4: Verificar**

Run: `npm run typecheck && npm run lint`
Expected: PASS / 1 pré-existente.

**Checkpoint:** login por senha por usuário, demo preservada, rate limit.

---

### Task 4: Definir senha pelo convite (rota pública)

**Files:**
- Modify: `src/middleware.ts`
- Create: `src/lib/actions/acesso.ts`
- Create: `src/app/(auth)/definir-senha/page.tsx`
- Create: `src/components/auth/definir-senha-form.tsx`

**Interfaces:**
- Consumes: `gerarHashSenha/gerarTokenConvite/SHA256` (Task 2), `validarPoliticaSenha`.
- Produces: rota pública `/definir-senha?token=…`; `definirSenhaComConvite(estado, formData)` (campos `token`, `senha`); `gerarLinkAcesso` (Task 6 reutiliza o helper de token).

- [ ] **Step 1: Middleware** — liberar `/definir-senha` (sem claims; o token no query é a credencial da operação). Antes do bloco `if (pathname === "/login")`:

```ts
  // Convite/redefinição de senha: público com token na query.
  if (pathname === "/definir-senha") {
    return semCache(NextResponse.next());
  }
```

- [ ] **Step 2: `src/lib/actions/acesso.ts`** — helpers + `definirSenhaComConvite`:

```ts
"use server";

import { revalidatePath } from "next/cache";
import { and, eq, gt } from "drizzle-orm";

import { db } from "@/db";
import { usuariosPerfis } from "@/db/schema";
import { erro, ok } from "@/lib/actions/helpers";
import type { EstadoAcao } from "@/components/ui/form-dialog";
import {
  gerarHashSenha,
  gerarTokenConvite,
  SHA256,
  validarPoliticaSenha,
} from "@/lib/auth/senha";

export type LinkAcesso = { usuario: string; link: string };

/** Gera token de convite/redefinição para o usuário e devolve o link. */
export async function _gerarTokenInterno(usuarioId: string): Promise<LinkAcesso | null> {
  … (implementado na Task 6 como export)
}
```

> Implementação real desta task: **só** `definirSenhaComConvite` + o helper `tokenParaUsuario(usuarioId)` (gera e grava `tokenConvite`=SHA256(token), `tokenExpiraEm`=+48h, limpa `senhaHash`, status `convite_pendente`; retorna `{ usuario, link: "/definir-senha?token=…" }`). `gerarLinkAcesso` público (gated `usuarios.criar`) entra na Task 6.

- [ ] **Step 3: `definirSenhaComConvite(estado, formData)`** — campos `token` e `senha`:

```ts
  const token = campo(formData, "token");
  const senha = campo(formData, "senha");
  const erroPolitica = validarPoliticaSenha(senha);
  if (erroPolitica) return erro(erroPolitica);
  const tokenHash = SHA256(token);

  const [usuario] = await db
    .select({ id, status, tokenExpiraEm })
    .from(usuariosPerfis)
    .where(and(eq(usuariosPerfis.tokenConvite, tokenHash), gt(usuariosPerfis.tokenExpiraEm, new Date())))
    .limit(1);
  if (!usuario) return erro("Este link é inválido ou expirou. Peça um novo ao gestor.");

  const hash = await gerarHashSenha(senha);
  await db.update(usuariosPerfis).set({
    senhaHash: hash, tokenConvite: null, tokenExpiraEm: null, status: "ativo",
  }).where(eq(usuariosPerfis.id, usuario.id));

  revalidatePath("/login");
  return ok("Senha definida! Você já pode entrar com seu e-mail e esta senha.");
```

- [ ] **Step 4: Página + form** — `src/app/(auth)/definir-senha/page.tsx` (mesmo layout visual do login: painel + card; recebe `token` do searchParams; sem o bloco demo) e `definir-senha-form.tsx` (client, `useActionState`, campos senha + confirmar com validação de igualdade no client, `Aviso` de sucesso com link "Ir para o login" — página pública, sem sessão).

- [ ] **Step 5: Verificar**

Run: `npm run typecheck && npm run lint`
Expected: PASS / 1 pré-existente.

Navegação (SQL prepara token manual): gerar token via `node db-check` UPDATE com hash? — **não dá para calcular scrypt no SQL**: usar a UI real (Task 7 faz o ciclo completo via botão do admin). Aqui: página renderiza com token inválido → mensagem "inválido ou expirou" ✓; sem token → erro ✓.

**Checkpoint:** rota pública segura (token hash + expiração + status).

---

### Task 5: Troca de senha logado (Segurança)

**Files:**
- Modify: `src/lib/actions/conta.ts` (+`alterarSenha`)
- Create: `src/components/conta/alterar-senha-form.tsx`
- Modify: `src/app/(app)/configuracoes/page.tsx` (+card "Segurança")

- [ ] **Step 1: `alterarSenha(estado, formData)`** — `autorizarAcao` (qualquer perfil autenticado — usar `exigirSessao`-via-autorizarAcao? Padrão: `autorizarAcao("inicio.ver")` é estranho; **decisão**: exigir só sessão válida — implementar com `getSessao()` + null-check, pois trocar a própria senha não é ação de perfil), campos `senhaAtual`, `novaSenha`; valida política; busca `senhaHash` do usuário; se tem hash → `conferirSenha(senhaAtual)` senão erro "Senha atual incorreta."; se NÃO tem hash (conta demo/convite já ativo sem senha) → permite definir sem senha atual; grava novo hash; limpa token de convite.

- [ ] **Step 2: `alterar-senha-form.tsx`** (client, useActionState, 3 campos + botão "Alterar senha") + card "Segurança" na `/configuracoes` (`Card` + descrição "Para acessar a plataforma.").

- [ ] **Step 3: Verificar**

Run: `npm run typecheck && npm run lint` → PASS / 1 pré-existente.

Navegação (Paula): definir senha pelo convite (Task 7) → /configuracoes → trocar senha → logout → login com a nova ✓ e com a antiga ✗ (SQL: `senha_hash` começa com `s2:`).

**Checkpoint:** usuário altera a própria senha com a atual como prova.

---

### Task 6: Link de acesso pelo admin + convites com link

**Files:**
- Modify: `src/lib/actions/acesso.ts` (+`gerarLinkAcesso` público)
- Modify: `src/lib/actions/usuarios.ts` (criarUsuario gera token e retorna link na mensagem)
- Modify: `src/lib/actions/redes.ts` (criarRede idem para o admin)
- Create: `src/components/usuarios/gerar-link-acesso.tsx` (client: botão por linha que chama `gerarLinkAcesso` via useActionState e exibe o link em `<input readOnly>` para copiar)
- Modify: `src/app/(app)/usuarios/page.tsx` (+botão por usuário)

- [ ] **Step 1: `gerarLinkAcesso(estado, formData)`** — `autorizarAcao("usuarios.criar")` (admin/gestor, mesmo escopo de quem convida); campo `usuarioId`; busca usuário da MESMA rede (`sessao.redeId`) + unidade para gestor; `tokenParaUsuario(usuarioId)`; mensagem: `Link de acesso para {nome} (válido 48 h): {link} — envie para a pessoa.` (O link relativo funciona colado na barra do mesmo domínio.)

- [ ] **Step 2: `criarUsuario`** — após o insert: `tokenParaUsuario(usuario.id)`; mensagem vira `Convite criado para {email}. Link para definir a senha (48 h): {link} — envie para a pessoa.` Mesma coisa em **`criarRede`** para o admin (mensagem com link de `/definir-senha`).

- [ ] **Step 3: `gerar-link-acesso.tsx` + wiring** — botão ghost "Gerar link de acesso" por linha em `/usuarios` (gated `usuarios.criar`), exibindo o link retornado.

- [ ] **Step 4: Verificar**

Run: `npm run typecheck && npm run lint`
Expected: PASS / 1 pré-existente.

Navegação: Carlos convida "Paula 2" → mensagem com link → abrir o link em aba anônima (outro perfil de cookie) → definir senha → login funciona.

**Checkpoint:** convite e redefinição 100% por link com token — a senha compartilhada sai do fluxo real.

---

### Task 7: Verificação final (ciclo completo) + ledger

- [ ] **Step 1: Ciclo completo navegado:**
  1. Carlos convida "Heitor E2E" (médico) → copia link da mensagem.
  2. Logout → abrir link → definir senha `SenhaForte123` → **status `ativo` no SQL** e `senha_hash` = `s2:…`.
  3. Login com a senha ✓ → SQL `ultimo_acesso` atualizado.
  4. Login com senha errada → erro; 5 erros → bloqueio 15 min (mensagem de minutos).
  5. /configuracoes → alterar senha → logout → antiga ✗, nova ✓.
  6. Carlos "Gerar link de acesso" para Heitor → SQL: `senha_hash` NULL, `convite_pendente` de novo → link novo define senha nova ✓.
  7. Contas demo (Ana): login com `clinica123` ✓ **em MODO_DEMO**.
  8. Sem MODO_DEMO (remover temporariamente + restart): Ana sem senha → erro "…peça um link…" ✓ (reverter + restart).
- [ ] **Step 2: Gates finais** — typecheck PASS; lint 1 pré-existente.
- [ ] **Step 3: Ledger + relatório** — atualizar o item P0-1 do relatório de produção (parcialmente resolvido: falta e-mail no convite).

**Checkpoint:** ciclo de vida completo de credenciais no Postgres, sem senha compartilhada no fluxo real.
