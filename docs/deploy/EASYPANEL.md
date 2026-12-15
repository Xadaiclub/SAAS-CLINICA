# Deploy em EasyPanel (VPS) — guia passo a passo

> O app é Next.js 16 full-stack (Node) — em um VPS ele roda **como projetado**:
> processo persistente com pool de conexões sempre quente (sem cold connect),
> runtime Node completo. O Supabase continua sendo o banco e o Storage dos anexos.

## 1. VPS + EasyPanel

1. Alugar um VPS (Ubuntu 22.04/Debian 12, mínimo 2 GB RAM — pode ser no Brasil:
   Locaweb, Umbler, HostGator BR, ou internacional: Hetzner/DigitalOcean).
2. Instalar o EasyPanel (1 comando no terminal do servidor):
   ```
   curl -sSL https://get.easypanel.io | sh
   ```
3. Acessar `http://IP-do-servidor` e criar o login do painel.

## 2. Criar o app no EasyPanel

1. **Projects → New Project** (ex.: `prontu`) → **New App** → nome `prontu`.
2. Aba **Source**: conectar o GitHub → repo `Xadaiclub/SAAS-CLINICA` → branch `main`.
   - Build: **Dockerfile** (o repo já tem).
   - Ativar **Rebuild on push** (deploy contínuo igual ao Cloudflare).
3. Aba **Environment** (Variables) — adicionar:

| Nome | Valor |
|---|---|
| `DATABASE_URL` | `postgresql://postgres.wqknikvlembarleqgcog:<senha>@aws-0-us-east-2.pooler.supabase.com:5432/postgres` (pooler **5432** — processo persistente usa session mode) |
| `AUTH_SECRET` | segredo forte novo (não reaproveitar o do Cloudflare) |
| `SUPABASE_URL` | `https://wqknikvlembarleqgcog.supabase.co` (anexos) |
| `SUPABASE_SECRET_KEY` | a `sb_secret_…` do projeto (anexos) |

   **NÃO definir**: `MODO_DEMO`, `SENHA_DEMO_HASH`.
4. **Deploy** (primeiro build ~3-5 min).

## 3. Domínio

1. No EasyPanel, app `prontu` → **Domains** → adicionar `prontu.xadaisistemas.com.br`
   (o painel emite o certificado Let's Encrypt sozinho).
2. No **Cloudflare** (DNS do domínio): apontar o subdomínio ao VPS —
   **A record** `prontu` → IP do servidor (proxy laranja opcional; se usar proxy,
   deixar SSL/TLS mode = **Full**).
3. O registro antigo do Workers pode ser removido quando o VPS estiver validado.

## 4. Smoke pós-deploy

1. `https://prontu.xadaisistemas.com.br/api/health` → `{"ok":true}`.
2. `/login` → entrar com a conta da clínica já criada (os dados estão no Supabase —
   **mudar de host NÃO perde dado nenhum**).
3. Agenda + pacientes + atendimento funcionando; anexar um PDF no prontuário
   (o objeto vai para o bucket do Supabase, igual antes).

## 5. Observações

- **Backup**: o dado clínico fica no Supabase (backups diários no plano pago;
  no free, exportar periodicamente). O Storage dos anexos segue no Supabase.
- **Atualizações**: `push na main` → rebuild automático no EasyPanel.
- **Rollback**: EasyPanel guarda imagens anteriores — 1 clique para voltar.
- O deploy no Cloudflare Workers continua existindo como fallback independente
  (domínio apontando para lá reativa em 1 minuto).
