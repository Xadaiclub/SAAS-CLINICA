# AGENTS.md

Scaffold de microSaaS (Vitalia Care) para redes de clínicas: Next.js 16 App Router, React 19, TypeScript strict, Tailwind 4, Drizzle ORM (node-postgres). Código, UI e README em pt-BR — siga os nomes em português (`sessao`, `acao`, `redeId`, `unidadeId`).

## Comandos

- `npm run dev` / `build` / `start` / `lint` / `typecheck`. `npm run dev` roda via `scripts/dev.mjs` (fixa `DATABASE_URL` e sobe com `--webpack` — veja "Armadilhas desta máquina").
- **Não há testes nem CI.** Verificação mínima após qualquer mudança: `npm run typecheck` e depois `npm run lint`.
- Alias de caminho: `@/*` → `src/*`.

## Banco de dados

- `npx drizzle-kit push` cria as tabelas a partir de `src/db/schema.ts`. **`drizzle.config.json` tem a URL hardcoded** (`postgres:postgres@127.0.0.1:5432/vitalia_db`) — ele ignora o `DATABASE_URL` do `.env`.
- Seed explícito: `psql "$DATABASE_URL" -f supabase/migrations/0003_seed.sql`. Mas não é obrigatório: no primeiro login com a tabela `redes` vazia, `garantirDadosDeExemplo()` (`src/lib/auth/seed.ts`) executa o próprio seed SQL.
- `src/db/schema.ts` deve espelhar o SQL de `supabase/migrations/` (0001_schema + 0004_prontuario + 0006_ficha_clinica; enums com os mesmos nomes SQL). Ordem das migrations do Supabase: 0001_schema → 0002_rls → 0003_seed → 0004_prontuario → 0005_prontuario_rls (só Supabase) → 0006_ficha_clinica → 0007_pacientes_update_medico (só Supabase).

## Autenticação (não é Supabase Auth ainda)

- Sessão = cookie assinado HMAC-SHA256 (`vitalia_sessao`) com Web Crypto, para funcionar no middleware edge. Supabase Auth é só o alvo de migração (passo 5 do README) — não introduza outra auth.
- A lógica do cookie em `src/lib/auth/session.ts` é deliberada: `SameSite=None; Secure; Partitioned` em HTTPS (o preview roda em iframe de outro domínio) e `Lax` em localhost; `Secure` só quando `x-forwarded-proto` é https. Não "simplifique".
- Em `segredo()`, o `||` que ignora `AUTH_SECRET` vazio é intencional (HMAC com chave vazia quebra o login).
- Demo: `SENHA_DEMO_HASH` é o SHA-256 de `clinica123`; se vazio, qualquer senha com 4+ letras entra. Contas de exemplo no README; o menu "Ver como" (rodapé da sidebar) troca de perfil sem logout.

## Permissões e escopo (a regra mais importante)

- Fonte única: `src/lib/permissions.ts` (`MATRIZ_PERMISSOES` + `can(usuario, acao)`). Menu (`nav.ts`), rotas e server actions derivam dela.
- Esse arquivo é importado pelo middleware (edge): **não pode depender de banco, `next/headers` nem React**.
- Três barreiras sempre juntas: middleware (rota), `exigirPermissao(acao)` na página e `autorizarAcao(acao)` na server action (retorna `{ok, erro}` em vez de redirecionar).
- Página nova exige 4 toques: novo `Acao` na union + linha na matriz + entrada em `ROTAS_PROTEGIDAS` + item em `ITENS_MENU`.
- Multi-tenant: toda consulta filtra `rede_id`; não-admin também por `unidade_id`; perfil `medico` só a própria agenda (`profissionalId`). Use os helpers de `src/lib/data/escopo.ts` (`filtroUnidade`, `unidadeAtiva`, `unidadesVisiveis`) — nunca escreva query sem escopo.

## LGPD e dados de paciente

- CPF, telefone e e-mail aparecem mascarados nas listas via `src/lib/format.ts` (`mascaraCpf`, `mascaraTelefone`…). Contato completo só para quem tem `pacientes.ver_contato` (componente `revelar-contato`).
- Datas no fuso `America/Sao_Paulo` com offset fixo `-03:00` (sem horário de verão); semana começa na segunda. Formate sempre com `src/lib/format.ts`.

## Design system vivo

- `/design-system` é a **referência única** do visual do projeto (tokens, tipografia,
  componentes e padrões) — visível para `admin_rede`.
- Antes de construir qualquer UI: consulte a tela. Componente novo: implemente em
  `src/components/ui/*` (ou token em `globals.css`), **adicione o exemplo na tela
  /design-system** e só então use. Componente renderizado em qualquer tela mas
  ausente de /design-system = falha de processo.
- Swatches da tela de referência usam `var(--token)` inline: mudar `globals.css`
  atualiza a referência automaticamente.

## Server actions e UI

- `"use server"` em `src/lib/actions/*`; assinatura `(estado: EstadoAcao, formData: FormData) => Promise<EstadoAcao>` para `useActionState`; versões só-com-formData para `<form action={…}>` (menus "…"). Helpers `ok/erro/campo/opcional/numero` em `src/lib/actions/helpers.ts`; sempre `revalidatePath` após mutação.
- Sistema visual 60-30-10 com tokens em `globals.css`: verde `#0E7C66` só na ação primária — uma por tela; ações secundárias são `ghost`/`secondary` ou vivem em menu. Componentes em `src/components/ui/` são estilo shadcn/ui adaptados aos tokens — prefira reusá-los a criar novos.

## Middleware

- Toda resposta sai com `Cache-Control: no-store`. `/login` é a única rota pública; o matcher já exclui `api`, `_next/static` e estáticos — novas rotas de API não passam pelo middleware e precisam de guarda própria.

## Armadilhas desta máquina (D:\)

- `D:` é disco removível **FAT32**: o Turbopack não roda (precisa criar junction points, que FAT32 não suporta — os error 1 "Função incorreta"). `dev` e `build` já usam `--webpack` no `package.json`; não remova a flag.
- Há uma variável de ambiente de **usuário** `DATABASE_URL=file:./dev.db` (sobra de projeto Prisma/SQLite) que vence o `.env` em qualquer `next dev`/`next start` — faz o `pg` conectar sem senha (`SASL: client password must be a string`). O `npm run dev` usa `scripts/dev.mjs`, que fixa o valor do `.env` antes de subir. Qualquer novo script que invoque o Next precisa fazer o mesmo.
- O banco local do projeto é `vitalia_db` (o `app_db` tem tabelas de outro projeto).
- `next dev` reanexa sozinho um bloco "nextjs-agent-rules" no final deste arquivo — deixe o bloco lá.
- O Next 16 emite aviso de que a convenção `middleware` está deprecada em favor de `proxy.ts`. Migração é decisão separada (codemod `@next/codemod middleware-to-proxy`), não faça incidentalmente.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
