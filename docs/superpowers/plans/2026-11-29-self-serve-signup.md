# Self-serve signup — nova clínica em /criar-conta — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: executing-plans (inline, padrão da sessão). Steps com checkbox.
>
> **Rulings herdadas:** ledger manual (sem Git); gates typecheck → lint (1 pré-existente em sidebar.tsx:51) → navegação + SQL; auth real no Postgres (0008) já implementada; padrão de auth = **POST nativo para rotas /api/auth/* sem JS**.

**Goal:** Visitante público cria, em um único fluxo, a conta de admin de uma NOVA clínica (rede + usuário admin_rede + senha própria) e entra já logado — depois convida a equipe pelos links existentes.

**Architecture:** Segue o padrão de auth do repo (POST nativo para `/api/auth/*`, redirecionamento com cookie assinado). A página `/criar-conta` é pública; o POST `/api/auth/criar-conta` faz a transaction (`redes` + `usuarios_perfis` admin_rede **ativo com senha_hash**) e `redirecionarComSessao` para `/inicio`. Middleware libera a rota (logado → `/inicio`).

**Tech Stack:** Next.js 16, Drizzle, `lib/auth/senha.ts` (scrypt) e `rota.ts` (cookie) existentes.

**Spec:** Pedido do parceiro (2026-11-29): "em /login o novo usuário consiga criar uma conta e uma nova rede e convidar pessoas; depois o teste end to end". Sem arquivo de spec (bounded); ledger registra.

## Global Constraints

- **Segurança:** transação única (rede + admin nascem juntos); `senha_hash` scrypt (`validarPoliticaSenha` ≥8); e-mail/slug únicos com pré-verificação + constraints; **sem** rate limit nesta fase (spam de redes = P1 billing/quota, anotar no ledger).
- **Rota pública:** exceção no middleware (logado → `/inicio`).
- **Nada de e-mail** (P1-2 segue) — o admin já nasce logado; os convidados recebem link copiável (fluxo existente).
- **Tokens do projeto** (`lib/projeto.ts`) para marca; pt-BR; verde único por tela.
- **Verificação:** typecheck → lint (1 pré-existente) → navegação + SQL.

## Interfaces (pre-flight)

- Task 1 → 2: POST nativo para `/api/auth/criar-conta` com os campos `nomeClinica/slug/adminNome/adminEmail/senha/confirmarSenha` ✓
- Task 2 → 3: página renderiza o erro do redirect (`?erro=`) ✓
- Task 2 → 4 (E2E): sessão criada via `redirecionarComSessao` ✓

## File Structure

```
src/app/(auth)/criar-conta/page.tsx   # página pública (Task 1)
src/app/api/auth/criar-conta/route.ts # POST: transaction + sessão (Task 2)
src/middleware.ts                     # +/criar-conta pública (Task 3)
src/app/(auth)/login/page.tsx         # +link "Sua clínica é nova?" (Task 3)
```

---

### Task 0: Ledger

- [ ] Criar `.superpowers/sdd/2026-11-29-self-serve/progress.md` (header padrão + spec em chat). **Checkpoint:** ok.

### Task 1: Página pública `/criar-conta`

**Files:**
- Create: `src/app/(auth)/criar-conta/page.tsx`

- [ ] **Step 1: Página** — mesmo layout do login (painel institucional lg + formulário central) com tokens (`PROJETO/inicialMarca`), formulário **nativo** (POST `/api/auth/criar-conta`, campos `nomeClinica/slug/adminNome/adminEmail/senha/confirmarSenha`, `autocomplete` apropriados, `?erro=` exibido em `Aviso`), link de volta para `/login`.

- [ ] **Step 2: Verificar** — typecheck PASS; navegação deslogada renderiza (rota ainda sem handler: POST dará 404 até Task 2 — só layout).

**Checkpoint:** página pública composta com os tokens.

### Task 2: Rota POST `/api/auth/criar-conta`

**Files:**
- Create: `src/app/api/auth/criar-conta/route.ts`

- [ ] **Step 1: Rota** (padrão do `entrar`): valida campos (nome ≥3, slug regex + único, e-mail válido + único, política de senha + confirm igual), **transaction** (`INSERT redes` + `INSERT usuarios_perfis` admin_rede `ativo` com `senhaHash`), `revalidatePath("/redes")`, `redirecionarComSessao("/inicio", id, https)`. Erros: `redirecionarComErro("/criar-conta?erro=…")` (mensagem específica por validação; conflito de constraint → mensagem amigável).

- [ ] **Step 2: Verificar** — typecheck/lint; curl POST com dados válidos → 303 → `/inicio` + cookie; SQL → rede + admin `ativo` com `s2:`; POST repetido (mesmo slug) → erro amigável.

**Checkpoint:** ciclo de criação + sessão via HTTP puro.

### Task 3: Middleware + link no login

**Files:**
- Modify: `src/middleware.ts` — `if (pathname === "/criar-conta")` público (com claims → `/inicio`).
- Modify: `src/app/(auth)/login/page.tsx` — abaixo do form: link "Sua clínica é nova? **Criar conta do administrador**" → `/criar-conta`.

- [ ] **Step 1:** implementar. **Step 2:** typecheck/lint; navegar `/login` → link visível; `/criar-conta` carrega deslogado; logado → `/inicio`.

**Checkpoint:** caminho público completo.

### Task 4: E2E end-to-end (o teste pedido)

- [ ] **Passo 1:** deslogado → `/login` → "Criar conta" → criar **Clínica Vida Nova** (dono.vidanova@…) → cai em `/inicio` logado → **SQL**: rede `vida-nova` + admin `ativo` com `s2:`.
- [ ] **Passo 2:** convidar **médico** (Rafael E2E) e **recepção** (Téo E2E) → capturar os 2 links.
- [ ] **Passo 3:** logout → abrir link do médico → definir senha → SQL `ativo` → login médico → agenda própria vazia (isolamento) ✓.
- [ ] **Passo 4:** abrir link da recepção → definir senha → login recepção → criar paciente → SQL ✓.
- [ ] **Passo 5:** login dono → `/usuarios` lista os 3 ✓; `/pacientes` da rede nova não mostra pacientes da Vitalia (isolamento) ✓; contas de exemplo (Carlos) intactas ✓.
- [ ] **Step 6: Gates** — typecheck PASS; lint 1 pré-existente.
- [ ] **Step 7: Ledger** — tasks + rulings (rate limit de signup P1, e-mail de convite P1-2) + atualização do relatório de produção.

**Checkpoint:** self-serve completo — visitante vira admin de uma nova clínica e monta a equipe, sem SQL.
