# Deploy em produção — checklist executável (Prontu)

> O código está pronto: auth própria (scrypt + cookie assinado), self-serve signup,
> rate limit de login e de signup, seed gateado (só MODO_DEMO), headers de segurança,
> fail-fast de segredo. O que falta são **contas e segredos do parceiro** (Supabase,
> hospedagem) — este documento é o passo-a-passo, na ordem.

## 0. Decisões já tomadas (chat, 2026-12-02)

- **Auth:** própria no Postgres (migration 0008) — **não usa Supabase Auth**; logo,
  *não* precisa de Custom Access Token Hook (item antigo do P0-3 caiu).
- **Conflito de agenda:** avisar e permitir (P1-7 implementado).
- **Rate limit:** login e signup são in-memory por instância — em produção
  multi-instância, mover para o proxy/CDN (anotado na §4 do relatório).

## 1. Supabase — projeto criado ✓ (2026-12-15)

- Projeto: `wqknikvlembarleqgcog` · região **aws-0-us-east-2** (descoberta por probing do
  pooler — o projeto foi criado na região padrão; se quiser LGPD estrito com dados em
  São Paulo, criar projeto novo em `sa-east-1` e rodar o §2 de novo — é só trocar a URL).
- **Novos projetos do Supabase NÃO têm o host `db.<ref>.supabase.co`** — o acesso é
  exclusivamente pelo **pooler**: `postgresql://postgres.<ref>:<senha>@aws-0-us-east-2.pooler.supabase.com:<porta>/postgres`.
  - **5432 (session)** — migrations e o app hoje (suporta prepared statements).
  - **6543 (transaction)** — para serverless escalando; testar no deploy (pgbouncer +
    prepared statements podem exigir ajuste).
- Credenciais do parceiro em `.env.supabase` (gitignored): chaves de API (publishable/
  secret — só para Storage, P1-1) + `PASSWORD` do banco.

## 2. Migrations — **APLICADAS E VALIDADAS ✓ (2026-12-15)**

```powershell
$env:DATABASE_URL = "postgresql://postgres.wqknikvlembarleqgcog:<senha>@aws-0-us-east-2.pooler.supabase.com:5432/postgres"
node scripts/aplicar-migrations.mjs --skip=0003   # seed NUNCA em produção (P0-4)
```

- Resultado: **7/7 arquivos** (0001, 0002_rls, 0004, 0005_rls, 0006, 0007, 0008) — validado
  por SQL: 10 tabelas, **10/10 com RLS habilitado, 33 policies**.
- **Role `postgres` tem `bypassrls`** (verificado em `pg_roles`): o app conecta SEM sessão
  Supabase e passa por cima da RLS — a proteção primária continua sendo o scoping de
  aplicação (toda query filtra `rede_id` — auditado). A RLS protege os acessos externos
  via API pública do Supabase (defesa em profundidade).
- **Smoke funcional contra o Supabase real** (build de produção local, 2026-12-15):
  self-serve → convite → definir senha (uso único) → login → paciente → agendar →
  **conflito gravado com aviso** (P1-7) → confirmar pelo menu → SQL conferido a cada passo.
  Base limpa depois dos testes (0 redes/usuarios/pacientes — pronta para o go-live).

## 3. Variáveis de ambiente (produção)

| Chave | Valor |
|---|---|
| `DATABASE_URL` | connection string do Supabase (pooler 6543 no serverless) |
| `AUTH_SECRET` | segredo forte — `openssl rand -base64 32` (**obrigatório**: sem ele o app recusa subir em produção) |
| `SUPABASE_URL` | `https://wqknikvlembarleqgcog.supabase.co` (**obrigatória para os anexos** — sem ela os anexos usam FS local e falham em serverless) |
| `SUPABASE_SECRET_KEY` | a `sb_secret_…` do projeto (**obrigatória para os anexos** — server-side apenas, nunca no browser) |
| `SUPABASE_BUCKET` | opcional (default `anexos-prontu`, criado automaticamente) |
| `MODO_DEMO` | **NÃO definir** (bloco demo some; contas sem senha não entram) |
| `SENHA_DEMO_HASH` | **NÃO definir** |

## 4. Hospedagem — Cloudflare Workers (**atual em 2026-12-15**)

- App no ar: **https://prontu.xadaisistemas.com.br** — Workers + OpenNext, CI via push na `main`.
- **Deploy command**: `opennextjs-cloudflare build && opennextjs-cloudflare deploy` (via npx).
- `wrangler.jsonc` comprometido no repo: Hyperdrive binding `HYPERDRIVE` (`5cd0506c…`), `nodejs_compat`, assets `ASSETS`, images `IMAGES`, service binding `WORKER_SELF_REFERENCE → saas-clinica`.
- **Secrets no Worker** (Settings → Variables and Secrets — aplicam na hora, sem re-build): `DATABASE_URL` (pooler 6543), `AUTH_SECRET`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`.
- **Incidente resolvido (2026-12-15):** isolates frios hangavam no cold TCP para o pooler ("hung" no observability). Mitigação: `connectionTimeoutMillis` 10s no pool; causa-raiz eliminada com **Hyperdrive** (conexões sempre quentes na rede do Cloudflare). Validado pós-fix: health/login/criar-conta/atender no ar.
- Observability ligada — o `/api/health` loga o erro real do banco quando indisponível.

## 4b. Vercel (alternativa, não usada)

1. Importar o repo; Build `npm run build`; as mesmas envs da §3 (com `DATABASE_URL` pooler 6543).
2. Domínio + TLS (o cookie já liga `Secure`/`Partitioned` quando `x-forwarded-proto` é https).
3. **Não subir com dados de teste**: banco novo do Supabase nasce vazio (seed NÃO roda sem MODO_DEMO — validado).

## 5. Smoke pós-deploy (o mesmo E2E validado localmente em 2026-12-02)

1. `/login` — sem contas de exemplo; `/criar-conta` — criar a clínica real → cai logado.
2. `/usuarios` — convidar 1 recepção + 1 profissional; enviar os links (por e-mail/WhatsApp,
   hoje manual — P1-2).
3. Cada pessoa define a senha pelo link → entra com a senha própria.
4. Recepção cadastra paciente, agenda consulta; **agendar outra no mesmo horário do mesmo
   profissional → o aviso "Atenção: … encaixe" deve aparecer** (P1-7).
5. Confirmar/cancelar pelo menu "Mais ações" da agenda.
6. Profissional atende do card "Próximo paciente" do dia (consulta do dia) → anotação salva,
   status `atendido`.
7. `/api/health` → `{"ok":true}`; headers `X-Content-Type-Options`/`Referrer-Policy` presentes.

## 6. Decisões/pendências que continuam abertas (do relatório de produção)

- **P1-2 e-mail/WhatsApp** (convite manual) · **P1-1 anexos → Supabase Storage** ·
  **P1-4 claims congelados** (re-login) · **P1-5 LGPD operacional** (política/consentimento/
  backup/DPO) · **rate limit multi-instância no proxy** · **CSP + X-Frame-Options**
  (hoje deliberadamente ausentes: preview roda em iframe; habilitar quando o preview não
  for mais necessário) · **P1-3**: login de pendente já bloqueia por design (sem senha não
  entra; mensagem orienta o link).
