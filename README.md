# Vitalia Care — scaffold de gestão para redes de clínicas

Scaffold de microSaaS (Next.js 15 App Router + TypeScript strict) para uma rede
com várias unidades, cada uma com recepção, equipe clínica e um gestor local.
Interface calma, uma ação primária por tela e dados de pacientes sempre mascarados.

## Como rodar localmente

```bash
# 1. dependências
npm install

# 2. variáveis de ambiente
cp .env.example .env
# ajuste DATABASE_URL e AUTH_SECRET (para o scaffold, SENHA_DEMO_HASH já vem no .env)

# 3. criar as tabelas (Drizzle no banco local)
npx drizzle-kit push

# 4. dados de exemplo (unidades, equipe, pacientes, agenda da semana)
psql "$DATABASE_URL" -f supabase/migrations/0003_seed.sql

# 5. rodar
npm run dev        # http://localhost:3000
```

Senha das contas de exemplo: **clinica123** (hash em `SENHA_DEMO_HASH`). Se essa
variável estiver vazia — como no preview, onde o `.env` é gerenciado pela
plataforma — qualquer senha com 4 letras ou mais também entra, para facilitar a
demonstração.

> Nota técnica: o cookie de sessão só recebe o atributo `Secure` quando a
> requisição realmente chegou por HTTPS. Em HTTP puro o navegador descartaria o
> cookie e ninguém conseguiria logar — por isso a checagem usa
> `x-forwarded-proto`.

| Quem entra | Perfil | O que vê |
|---|---|---|
| `ana.souza@vitaliacare.com.br` | Recepção | agenda e pacientes da unidade |
| `rafael.moraes@vitaliacare.com.br` | Profissional | só a própria agenda |
| `marta.lima@vitaliacare.com.br` | Gestor da unidade | indicadores e equipe |
| `carlos.duarte@vitaliacare.com.br` | Admin da rede | todas as unidades |

O menu do usuário (rodapé da sidebar) tem um seletor **“Ver como”** para trocar de
perfil sem sair da conta — útil para apresentar o scaffold.

## Comandos

```bash
npm run dev        # desenvolvimento
npm run build      # build de produção
npm run start      # servidor de produção
npm run lint       # ESLint
npm run typecheck  # TypeScript
```

## Árvore de pastas

```
src/
├── app/
│   ├── (auth)/login/page.tsx          # tela de login (única rota pública)
│   ├── (app)/                         # tudo atrás do login
│   │   ├── layout.tsx                 # sidebar por perfil + shell
│   │   ├── inicio/page.tsx            # muda conforme o perfil
│   │   ├── agenda/page.tsx            # dia / semana
│   │   ├── pacientes/page.tsx         # lista mascarada
│   │   ├── pacientes/[id]/page.tsx    # ficha + consultas
│   │   ├── profissionais/page.tsx
│   │   ├── unidades/page.tsx          # só admin_rede
│   │   ├── usuarios/page.tsx          # admin_rede e gestor
│   │   ├── configuracoes/page.tsx
│   │   ├── sem-acesso/page.tsx
│   │   ├── loading.tsx                # skeleton padrão
│   │   └── error.tsx                  # erro com próximo passo
│   ├── api/health/route.ts
│   ├── globals.css                    # tokens 60-30-10
│   └── layout.tsx
├── components/
│   ├── agenda/  pacientes/  profissionais/  unidades/  usuarios/  conta/
│   ├── app/                           # sidebar, cabeçalho, seletor de unidade
│   └── ui/                            # shadcn/ui customizado pelos tokens
├── db/
│   ├── schema.ts                      # Drizzle (mesma estrutura das migrations)
│   └── index.ts
├── lib/
│   ├── actions/                       # server actions (agendamentos, pacientes…)
│   ├── auth/                          # session, server (guards), actions, demo
│   ├── data/                          # consultas sempre com escopo do perfil
│   ├── permissions.ts                 # matriz única + can()
│   ├── nav.ts                         # itens do menu com a permissão exigida
│   └── format.ts                      # máscaras LGPD e datas pt-BR
└── middleware.ts                      # primeira barreira de rota

supabase/migrations/
├── 0001_schema.sql                    # tabelas mínimas
├── 0002_rls.sql                       # policies RLS por rede e unidade
├── 0003_seed.sql                      # dados de exemplo
├── 0004_prontuario.sql                # tabelas do prontuário (anotações, versões, documentos, anexos)
├── 0005_prontuario_rls.sql            # RLS do prontuário (só roda no Supabase)
├── 0006_ficha_clinica.sql             # colunas da ficha clínica em pacientes
└── 0007_pacientes_update_medico.sql   # policy de UPDATE da ficha clínica pelo médico
```

## Controle de acesso

- **Matriz única** em `src/lib/permissions.ts` (`MATRIZ_PERMISSOES`) e um único
  helper `can(usuario, acao)`. Menu, rotas e ações derivam dela.
- **Middleware** (`src/middleware.ts`) bloqueia rota sem sessão e checa a ação da
  rota; quem não tem acesso cai em `/sem-acesso`.
- **Servidor**: `exigirPermissao(acao)` em cada página e `autorizarAcao(acao)` em
  cada server action. O item que o perfil não pode usar nem aparece no menu.
- **Dados**: `src/lib/data/*` sempre filtra por `rede_id` e, para não-admin, por
  `unidade_id`; o profissional recebe só a própria agenda.

## Sistema visual (60-30-10)

| Papel | Cor |
|---|---|
| 60% base | `#F7F8F7` fundo, `#FFFFFF` cards, `#1F2A2E` texto/sidebar, `#5B6B70` secundário |
| 30% estrutura | espaçamento 4px, padding 24px nos cards, 32–48px entre seções |
| 10% destaque | `#0E7C66` só em ação primária, item ativo, foco e seleção |

Cards sem borda (sombra de 1–2px), raio 12px em cards e 8px em botões/inputs,
alvos de toque ≥ 44px, foco visível. Estados semânticos dessaturados
(`--success`, `--warning`, `--destructive`, `--info`).

## Tela → ação primária

| Tela | Ação primária (botão verde) |
|---|---|
| Login | **Entrar** |
| Início (recepção) | **Agendar consulta** |
| Início (profissional) | **Iniciar atendimento** (no próximo paciente) |
| Início (gestor) | **Ver indicadores** (âncora no card de indicadores) |
| Início (admin da rede) | **Agendar consulta** (rede) + atalho para unidades |
| Agenda | **Agendar consulta** |
| Pacientes | **Cadastrar paciente** |
| Pacientes (ficha) | **Agendar retorno** |
| Profissionais | **Cadastrar profissional** |
| Unidades | **Nova unidade** |
| Usuários e perfis | **Convidar usuário** |
| Configurações da conta | **Salvar alterações** |
| Sem acesso / 404 | **Voltar para o início** |

Toda ação secundária é `ghost`/`secondary` ou vive em menu (ex.: confirmar e
cancelar consultas estão no menu "…" de cada linha da agenda).

## Migração para Supabase

1. Crie o projeto e rode, em ordem, as migrations de `supabase/migrations/`
   (schema → RLS → seed).
2. Configure o **Custom Access Token Hook** para colocar nos claims do JWT:
   `rede_id`, `unidade_id` e `perfil` (lidos por `0002_rls.sql`).
3. Crie os usuários no Supabase Auth com os mesmos e-mails de
   `usuarios_perfis`.
4. Preencha `NEXT_PUBLIC_SUPABASE_*` no `.env`.
5. Troque a leitura de sessão em `src/lib/auth/server.ts` por
   `supabase.auth.getUser()` + consulta a `usuarios_perfis`. O restante do app
   (menu, telas, server actions) continua igual: tudo já passa por `can()`.
