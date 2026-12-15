# Relatório de pendências para produção — Vitalia Care

**Data:** 2026-11-29 · **Ambiente:** Windows, dev server Next 16.4.6 (webpack), Postgres local, disco C: NTFS (~6,9 GB livres)
**Método:** execução E2E navegada (Playwright) do processo completo — conta, registro de usuário, registro de paciente, agendamento, confirmação, atendimento, prontuário — com verificação SQL a cada passo + auditoria do código-fonte de auth/seed/actions.

## 1. Execução do processo (o que foi testado de verdade)

| # | Passo (perfil) | Resultado | Evidência |
|---|---|---|---|
| 1 | Login com senha **errada** (Ana) | ✅ Rejeitado ("Senha incorreta") | UI |
| 2 | Login correto por formulário (Ana/`clinica123`) | ✅ Entra na /inicio | UI |
| 3 | **Criar usuário** (Carlos/admin) — Convidar usuário: Paula E2E, recepção, unidade JP | ✅ Criado `convite_pendente` | SQL |
| 4 | **Primeiro login da conta criada** (Paula) | ✅ Entra (senha compartilhada `clinica123`) | UI |
| 5 | Editar próprios dados (`salvarConta` — Paula) | ✅ Telefone persistido | SQL |
| 6 | **Criar paciente** (Paula/recepção) — Enzo E2E | ✅ Persistido (nome/CPF/nasc./tel.) | SQL |
| 7 | **Agendar consulta** (Paula) — Enzo + Rafael, 30/11 09:00 | ✅ `agendado` | SQL |
| 8 | **Confirmar consulta** (Paula) — menu "Mais ações" | ❌ **NÃO FUNCIONA** — 3 tentativas, **nenhum POST chegou ao servidor**, status permanece `agendado` | Log do servidor |
| 9 | **Atender** (Rafael) — anotação da consulta do Enzo | ✅ Anotação salva + consulta `atendido` (transação atômica) | SQL |
| 10 | Visão gestor (Marta) — início, usuários, ficha com contato completo | ✅ | UI |
| 11 | Visão admin (Carlos) — unidades, design system (admin-only), usuários | ✅ | UI |
| 12 | Logout / troca de perfil | ✅ | UI |

**Falha real encontrada:** passo 8. O menu "Mais ações → Confirmar presença" abre mas a ação **nunca dispara** — sintoma do bug de hidratação pré-existente (regeneração da árvore mata os handlers). Fluxo de **formulário** funciona (passos 6, 7, 9: POSTs confirmados no log); fluxo de **menu suspenso** morre. É bug do shell (`LayoutAplicado`/`Sidebar`), não das actions.

## 2. Pendências — BLOQUEANTES (não subir sem resolver)

### P0-1. Autenticação não tem senha por usuário 🔴 → **RESOLVIDA (2026-11-29)**
- **Implementada** (plano `docs/superpowers/plans/2026-11-29-auth-real-postgres.md`, migration 0008): senha por usuário com scrypt (`senha_hash`), convite/redefinição por link com token de uso único expirável (`token_convite`/`token_expira_em` — hash SHA-256 no banco), troca de senha em /configuracoes, rate limit no login (5 falhas → 15 min), gate `MODO_DEMO` para o bloco de demonstração.
- **Resta da P0-1:** o **e-mail** do convite ainda é enviado manualmente pelo admin (P1-2). Em produção multi-instância, mover o rate limit para o proxy.
- **Como funciona:** admin convida em /usuarios → copia o link → a pessoa define a própria senha → status `ativo`. Contas demo continuam funcionando apenas com `MODO_DEMO=1`.

### P0-2. Bug de hidratação no shell 🔴 → **RESOLVIDA (2026-12-02) — causa-raiz era o ambiente de dev, não o app**
- **Diagnóstico original ("hidratação: server renderiza header mobile; cliente espera Suspense") era especulação — desmentido**: 0 erros de hidratação em todos os console logs capturados.
- **Causa-raiz provada** (plano `docs/superpowers/plans/2026-12-01-fix-p0-2-shell.md`, evidências numeradas): o Playwright MCP grava console logs **dentro do projeto** (`.playwright-mcp/console-*.log`); o watcher do webpack não os ignorava → cada append invalidava o build → `[Fast Refresh] rebuilding` ~2/s → o dev overlay refrescava o router (`_rsc` ~2/s) → a árvore re-renderizava → dropdowns do Radix eram substituídos → "menus morrem". **Loop auto-sustentável** (o spam gera mais logs). Server-side: pares `GET /` + probe do devtools a cada ~1s sem interação.
- **Fix (dev-only):** `next.config.ts` → hook `webpack()` com `watchOptions.ignored` = globs default + `**/.playwright-mcp/**` + `**/*.log`. Pós-fix: `_rsc` idle 10s = **0** (antes 12-17); Confirmar presença e Cancelar funcionam de ponta a ponta (SQL provado); menu da conta/"Ver como" da sidebar funciona.
- **Produção NÃO era afetada por este bug** (sem watcher/HMR; app sem erros de hidratação). O que segue valendo em produção é a qualidade dos testes navegacionais (ver `Médias`).

### P0-3. Banco e RLS do Supabase ainda não aplicados 🔴 → **APLICADA E VALIDADA (2026-12-15)**
- **Executado** (checklist §2 de `docs/deploy/PRODUCAO.md`): 7 migrations (0001→0008 com os RLS 0002/0005/0007) aplicadas no projeto `wqknikvlembarleqgcog` (pooler `aws-0-us-east-2`, session 5432). SQL validou: 10 tabelas, 10/10 com RLS, 33 policies.
- **Smoke funcional contra o Supabase real** (build de produção local): self-serve, convite, definir senha, login, paciente, agendar, conflito avisado (P1-7), confirmar pelo menu — tudo gravado e conferido por SQL. Base limpa depois (0 registros — pronta para o go-live).
- **Ruling:** role `postgres` tem `bypassrls` (verificado) → proteção primária = scoping de aplicação; RLS = defesa em profundidade para acessos externos. **Falta só hospedar** (§4 do checklist) + smoke pós-deploy.

### P0-4. Seed de dados de exemplo dispara em produção 🔴 → **RESOLVIDA (2026-12-02)**
- `garantirDadosDeExemplo()` agora roda **só em MODO_DEMO** (`emModoDemo()` antes de qualquer query). Em produção, base vazia fica vazia — o fluxo de entrada é o self-serve `/criar-conta`.
- **Prova em produção real** (build + `next start`, `MODO_DEMO=0`, base vazia): após tocar o login e criar a clínica por /criar-conta → SQL: **1 rede, 1 unidade, 1 usuário** (o criado). Bloco de contas de exemplo ausente do HTML do /login.

### P0-5. Segredos e ambiente 🔴 → **PARCIALMENTE RESOLVIDA (2026-12-02) — código pronto; segredos reais no deploy**
- **Fail-fast:** `segredo()` (`session.ts`) **lança erro acionável em produção** se `AUTH_SECRET` estiver ausente, curto ou com o valor de exemplo (sessão assinada com segredo conhecido = forjável).
- **Headers de segurança** em `next.config.ts`: `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` (validados no servidor de produção local). `X-Frame-Options`/CSP ficam deliberadamente fora (preview em iframe) — decisão no `docs/deploy/PRODUCAO.md`.
- **Rate limit do login** já existe (5 falhas → 15 min). **Resta (depende do parceiro):** `AUTH_SECRET` real, segredos Supabase, TLS/domínio — §3 do checklist.

## 3. Pendências — ALTAS (subir com plano imediato)

### P1-1. Anexos em filesystem 🔸 → **RESOLVIDA (2026-12-15)**
- **Migrada para Supabase Storage**: bucket **privado** `anexos-prontu` (auto-criado, idempotente), operações 100% server-side com a secret key via REST/fetch (portável ao edge), download continua pela rota autenticada (sem URL assinada — o app é a única barreira). Caminho no bucket espelha o tenant: `<redeId>/<pacienteId>/<anexoId>.<ext>`.
- E2E provado: upload (objeto no bucket ✓), download pelo autor (200 pdf ✓), isolamento (outra unidade → 404 ✓), exclusão (row + objeto removidos ✓). **Nota de implantação:** DELETE usa a rota de administração do Storage (`/object/{bucket}/{path}`); a `/authenticated/` é só leitura.
- Env no runtime: `SUPABASE_URL` + `SUPABASE_SECRET_KEY` (sem elas cai no FS local → falha em serverless). Fallback FS mantido para dev.

### P1-2. E-mail/WhatsApp não existem 🔸
- `avisosEmail`/`avisosWhatsapp` são flags sem consumidor; convite de usuário, confirmação e lembrete de consulta dependem de um provedor (Resend/SES/Twilio).

### P1-3. Ciclo de vida do convite 🔸 → **RESOLVIDA (2026-12-02)**
- **Resolvido:** definir a senha pelo link **ativa** o usuário; redefinição volta para `convite_pendente`; **login de pendente é bloqueado por design** (sem `senha_hash` não entra em produção — mensagem orienta o link; provado no E2E em modo produção: "use o link que você recebeu da clínica").
- **Resta (ops):** revogação de link na UI; notificação de expiração (depende de e-mail, P1-2).

### P1-4. Claims da sessão congelados 🔸
- O cookie JWT embute `perfil`/`unidadeId` **no login**. Mudou o perfil do usuário? Ele segue com privilégios antigos até re-logar. Repensar ao migrar de auth.

### P1-5. LGPD operacional 🔸
- Sem política de privacidade/termos, sem consentimento registrado, sem política de retenção/backup, sem definição de DPO/encarregado. Máscaras e escopo já existem (bom), mas o processo LGPD não.

### P1-6. Signup self-serve sem rate limit 🔸 → **RESOLVIDA (2026-12-02)**
- `/api/auth/criar-conta` com limiter por IP (5 criações/hora, `x-forwarded-for`) **antes** de qualquer validação — 6ª tentativa volta com mensagem amigável (provado no E2E em modo produção: 5 passam, 6ª bloqueada). Best-effort por instância; em produção multi-instância mover para o proxy (nota no relatório §4).

### P1-7. Duplo agendamento sem aviso 🔸 → **RESOLVIDA (2026-12-02) — "avisar e permitir" (decisão do parceiro)**
- `criarAgendamento` detecta sobreposição no MESMO dia do MESMO profissional (status ≠ cancelado, intervalo calculado com a duração real) e devolve `{ok, mensagem, aviso}`: grava a consulta e o dialog fica aberto com **Aviso "Atenção: … confirme que é um encaixe"** (provado no E2E em produção). Consultas paralelas entre profissionais DIFERENTES seguem sem aviso (desenhado).
- Sucesso normal agora aparece como **toast** após o dialog fechar (feedback pós-fechamento global do FormDialog).

### P1-8. `mudarStatus` sem escopo de rede para admin_rede 🔸 → **RESOLVIDA (2026-12-01)**
- O `admin_rede` alterava status de agendamento por **ID puro** (sem `rede_id`) — um admin de outra rede poderia confirmar/cancelar consulta alheia por ID forjado. **Corrigido** no teste de agendamentos entre profissionais: `rede_id` adicionado em ambos os ramos (defense in depth); semântica provada por SQL (cross-rede = 0 linhas; 24 agendamentos legítimos intactos).

## 4. Pendências — MÉDIAS (qualidade/ops)

- **Sem testes automatizados nem CI** (todo o processo é navegacional; regressão depende de humano).
- **Lint:** 1 erro pré-existente (`sidebar.tsx:51`) — relacionado ao mesmo complexo de hidratação de P0-2 (o de `form-dialog.tsx` foi resolvido na refatoração do dialog de convite).
- **Deferred minors acumulados** (ver ledgers `.superpowers/sdd/*`): N+1 em `versoesDasAnotacoes`, hidratação (P0-2), `mascaraCpf(null)` → "CPF —", placeholder com contraste 2.9:1, sumário do design system fora de ordem, etc.
- **`middleware.ts` deprecado** → `proxy.ts` (codemod oficial); `middlewareClientMaxBodySize` deprecada → `proxyClientMaxBodySize`.
- **Performance:** ~1,1 s/request em dev no disco atual; medir em produção (build `--webpack` — Turbopack desativado por causa do FAT32 antigo; reavaliar no NTFS).
- **Observabilidade:** sem logs estruturados, sem error tracking (Sentry/afim), sem health-check externo, sem backup automático do Postgres.
- **`atendimento.iniciar`** segue na matriz sem uso (limpeza).

## 5. O que JÁ está pronto (pontos fortes)

- Isolamento multi-tenant consistente (toda query filtra `rede_id` + unidade/agenda; matriz única de permissões com 3 barreiras).
- Escritas clínicas atômicas (`db.transaction` + `SELECT FOR UPDATE` nas anotações).
- LGPD de exibição: máscaras, revelação explícita, escopo por perfil — provado nos 4 perfis.
- RLS desenhada e testada em banco scratch (0002/0005/0007 — 33 policies).
- Design system vivo (/design-system) + regra de processo no AGENTS.md.
- Fluxos clínicos completos executados e verificados em SQL (tabela acima).

## 6. Ordem sugerida para chegar em produção

1. ~~Fix de hidratação no shell~~ → **RESOLVIDA (2026-12-02)**: era loop de rebuild/refresh do dev (watcher × `.playwright-mcp`), fix dev-only no `next.config.ts`; confirmar/cancelar funcionam (SQL provado). Detalhe no P0-2 acima.
2. ~~Supabase Auth~~ → **FEITO (2026-11-29/12-01): auth real no Postgres** — senha por usuário (scrypt), convite/redefinição por link de uso único, troca de senha, rate limit no login, self-serve signup `/criar-conta` (rede + unidade + admin). ~~resta rate limit do signup~~ **FEITO (2026-12-02)**; resta: e-mail automático do convite (P1-2).
3. **Migrations no Supabase** — script pronto (`scripts/aplicar-migrations.mjs`); executa quando o projeto existir (`docs/deploy/PRODUCAO.md` §2). **P0-3**.
4. **Storage** para anexos (P1-1).
5. **Env/segredos de produção** — fail-fast + headers prontos; segredos reais no deploy (P0-5 parcial, `docs/deploy/PRODUCAO.md` §3).
6. **LGPD operacional** + backup/monitoramento (P1-5).
7. Testes E2E automatizados do fluxo executado nesta auditoria (hoje ele só existe como script manual).
