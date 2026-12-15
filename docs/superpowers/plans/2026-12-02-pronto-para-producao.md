# Pronto para produção — hardening + fluxo completo em modo produção — Plano

> **For agentic workers:** REQUIRED SUB-SKILL: executing-plans (inline, padrão da sessão).
> Steps com checkbox.

**Goal:** Deixar o projeto pronto para produção no que depende SÓ de código (decisões do
parceiro já tomadas) e validar **todo o fluxo funcional** rodando em **modo produção real**
(build + `next start` sem MODO_DEMO), do self-serve ao prontuário.

**Architecture:** 5 fixes de código (seed gate, fail-fast de segredo, conflito de agenda
"avisar e permitir", rate limit de signup, headers de segurança) + reconstrução do banco
local sem seed + build de produção + E2E navegacional completo no servidor de produção
local. O que depende do parceiro (Supabase, hospedagem, segredos reais) vai para
`docs/deploy/PRODUCAO.md` como checklist executável.

**Tech Stack:** Next.js 16 (build/start), Playwright MCP + SQL (db-check.cjs), psql.

**Spec:** Pedido do parceiro (2026-12-02): "preciso deixar o projeto pronto para rodar em
produção, todo o fluxo funcional testado e validado". Decisões em chat: P1-7 = **avisar e
permitir**; Supabase/hospedagem **ainda não existem** → código + checklist.

## Global Constraints

- pt-BR; gates typecheck → lint (**0 erros** a partir deste plano — o 1 pré-existente de
  `sidebar.tsx` é resolvido aqui).
- Fix dev/prod: seed gate e rate limit **best-effort por instância** (multi-instância →
  proxy, nota no relatório); headers SEM bloqueio de iframe (o preview roda em iframe —
  decisão documentada no checklist).
- E2E em modo produção: **sem MODO_DEMO** (bloco demo some; contas sem senha não entram).
- Banco local reconstruído **sem 0003_seed** (prova do P0-4 em base vazia); demo restaurada
  no fim (dev volta a se auto-seedear).
- Ledger: `.superpowers/sdd/2026-12-02-pronto-producao/progress.md`.

## File Structure

```
src/lib/auth/seed.ts                    # gate MODO_DEMO (P0-4)
src/lib/auth/session.ts                 # fail-fast AUTH_SECRET em produção (P0-5 código)
src/lib/actions/agendamentos.ts         # P1-7 aviso de conflito
src/app/api/auth/criar-conta/route.ts   # P1-6 rate limit
next.config.ts                          # headers de segurança
src/components/app/sidebar.tsx          # zerar o lint (eslint-disable justificado)
docs/deploy/PRODUCAO.md                 # checklist de deploy (Supabase/Vercel/env)
docs/relatorios/2026-11-29-pendencias-producao.md
```

---

### Task 0: Ledger

- [ ] Criar ledger com spec/rulings em chat (avisar-e-permitir; sem Supabase → checklist).

### Task 1: P0-4 — seed só em MODO_DEMO + lint zerado

**Files:** `src/lib/auth/seed.ts`, `src/components/app/sidebar.tsx`

- [ ] **Step 1:** no início do corpo de `garantirDadosDeExemplo`: `if (!emModoDemo()) return;`
      (produção nunca seedea; dev preserva o auto-seed). Import de `@/lib/auth/demo`.
- [ ] **Step 2:** zerar o lint do `sidebar.tsx:51` (`setAberto(false)` no efeito de troca de
      rota é intencional — fecha o menu mobile ao navegar): `eslint-disable-next-line` com
      comentário (padrão do repo, cf. form-dialog).
- [ ] **Step 3:** verificar — typecheck PASS; lint **0 erros**; navegação: login demo ainda
      funciona no dev (MODO_DEMO=1).

### Task 2: P0-5 (código) — fail-fast de AUTH_SECRET em produção

**Files:** `src/lib/auth/session.ts`

- [ ] **Step 1:** em `segredo()`: se `NODE_ENV === "production"` e o segredo está vazio OU
      é o valor de exemplo → `throw` com mensagem acionável ("defina AUTH_SECRET…").
      Dev continua com o comportamento atual (HMAC vazio quebra o login — intencional).

### Task 3: P1-7 — conflito de agenda: avisar e permitir

**Files:** `src/lib/actions/agendamentos.ts`

- [ ] **Step 1:** em `criarAgendamento`, antes do insert: buscar consultas do MESMO
      profissional no MESMO dia com `status != 'cancelado'` e calcular sobreposição em JS
      (`iniciaEm < novoFim && fim > novoInicio`, `fim = iniciaEm + duracaoMinutos`).
- [ ] **Step 2:** se houver conflito: gravar igual e devolver mensagem de sucesso COM aviso
      (`ok(...)`): "Consulta marcada para X. Atenção: PROF já atende das HH:MM às HH:MM
      nesse dia — revise se é um encaixe." (Aviso em `tom` sucesso mantém o fluxo; o FormDialog
      mostra `estado.mensagem`.)
- [ ] **Step 3:** verificar — typecheck/lint; E2E na Task 7 valida a mensagem real.

### Task 4: P1-6 — rate limit no signup

**Files:** `src/app/api/auth/criar-conta/route.ts`

- [ ] **Step 1:** Map em memória por IP (`x-forwarded-for` ou "local"): máx. 5 POSTs/hora →
      6ª volta `?erro=Muitas clínicas criadas deste endereço. Tente de novo mais tarde.`
      (mesmo padrão best-effort do login; nota multi-instância no relatório).
- [ ] **Step 2:** verificar — typecheck/lint; validação real na Task 7 (último teste).

### Task 5: Headers de segurança (sem quebrar o preview)

**Files:** `next.config.ts`

- [ ] **Step 1:** `async headers()`: `X-Content-Type-Options: nosniff`,
      `Referrer-Policy: strict-origin-when-cross-origin`,
      `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
      SEM `X-Frame-Options`/`frame-ancestors` (preview roda em iframe — decisão no
      checklist de deploy). SEM CSP estrito (precisa de nonce por rota — fica no
      checklist como follow-up).

### Task 6: Banco zerado + build de produção

- [ ] **Step 1:** matar dev server; `drop schema public cascade` no vitalia_db; aplicar
      migrations em ordem via psql **pulando 0003_seed**: 0001, 0002, 0004, 0005, 0006,
      0007, 0008 (0003 entra de volta no fim da sessão p/ demo do dev).
- [ ] **Step 2:** `npm run build` — deve passar com as mudanças (Next 16 + --webpack).
- [ ] **Step 3:** `next start` com env de produção inline: `AUTH_SECRET` real gerado,
      **sem** `MODO_DEMO`, `DATABASE_URL` do local; HEALTH 200.

### Task 7: E2E do fluxo completo em modo produção

- [ ] **Step 1 (entrada):** `/login` sem bloco de contas de exemplo; tentativa de login de
      conta inexistente → mensagem amigável (sem seed, nada existe).
- [ ] **Step 2 (self-serve):** `/criar-conta` → clínica "Clínica Produção E2E" + unidade +
      admin → logado em /inicio; SQL: 1 rede, 1 unidade, admin ativo com `s2:` (P0-4 provado:
      seed NÃO rodou em base vazia).
- [ ] **Step 3 (equipe):** convidar médica (Helena E2E Prod) + recepção (Bia E2E Prod) →
      definir senhas pelos links → SQL ativo.
- [ ] **Step 4 (recepção):** criar paciente; agendar 2 consultas (prof. diferente no mesmo
      horário = OK); agendar conflito no MESMO profissional → **mensagem com aviso de
      conflito** (P1-7); confirmar via menu → SQL confirmado; cancelar outra → SQL cancelado.
- [ ] **Step 5 (profissional):** login médica → atendimento com anotação → SQL `atendido` +
      anotação; isolamento (só a própria agenda).
- [ ] **Step 6 (negativos):** login de convite_pendente → mensagem do link; login de conta
      sem senha → mensagem de produção; `/api/health` 200.
- [ ] **Step 7 (rate limit — por último):** 5 POSTs `/api/auth/criar-conta` seguidos →
      6ª bloqueada (P1-6 provado); limpar o contador reiniciando o server depois.
- [ ] **Step 8:** SQL final de sanidade (contagens por tabela).

### Task 8: Docs de deploy + registros

- [ ] **Step 1:** `docs/deploy/PRODUCAO.md` — checklist executável: criar Supabase →
      aplicar migrations em ordem (com RLS 0002/0005/0007) → token hook → env template
      (AUTH_SECRET, DATABASE_URL, SEM MODO_DEMO) → Vercel → smoke pós-deploy; decisões
      pendentes (CSP/frames, rate limit multi-instância, storage).
- [ ] **Step 2:** relatório de produção: P0-4 RESOLVIDA, P1-6 RESOLVIDA, P1-7 RESOLVIDA
      (avisar), P0-5 parcial (código pronto; segredos reais no deploy), P0-3 com checklist
      pronto (executa quando o Supabase existir).
- [ ] **Step 3:** gates finais (typecheck/lint 0) + ledger; restaurar demo do dev
      (psql 0003_seed) e subir o dev server novamente para o parceiro.
