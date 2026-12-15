# Prontuário do Paciente (Fase 1) — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Registrar anotações clínicas por consulta e avulsas no prontuário do paciente, com tela de atendimento para o médico, histórico de versões para auditoria e acesso controlado por perfil.

**Architecture:** 4 tabelas novas (`prontuario_anotacoes`, `prontuario_anotacao_versoes`, `prontuario_documentos`, `prontuario_anexos`) criadas nesta fase, com UI/actions apenas para anotações. Segue os padrões do repo: server actions com `autorizarAcao`, data layer com escopo por perfil (rede/unidade/agenda própria), `schema.ts` espelhando migrations SQL, menu/telas derivados de `MATRIZ_PERMISSOES`.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript strict, Drizzle ORM 0.45 (node-postgres), Postgres local, Tailwind 4, Radix/shadcn-style UI própria.

**Spec:** `docs/superpowers/specs/2026-11-28-prontuario-design.md` (ler junto; este plano implementa a **Fase 1** da spec. Fases 2–4 ganham planos próprios depois que a Fase 1 existir, para não congelar interfaces prematuramente.)

## Global Constraints

- **Ambiente desta máquina (ver `AGENTS.md`):** `D:` é FAT32 — `dev`/`build` usam `--webpack` (não remova a flag). Existe env de usuário `DATABASE_URL=file:./dev.db` que sabota o `pg`; o `DATABASE_URL` real do projeto é `postgresql://postgres:postgres@127.0.0.1:5432/vitalia_db` (mesmo valor hardcoded em `drizzle.config.json`). Scripts SQL de teste devem usar essa URL literal.
- **Código e UI em pt-BR** — identificadores (`sessao`, `acao`, `redeId`, `unidadeId`), rótulos e mensagens.
- **Verificação (não há test runner nem Git no repo):** cada tarefa termina com `npm run typecheck` → `npm run lint` → passo de verificação de comportamento (navegação Playwright MCP ou consulta SQL). Sem `git commit` — checkpoints locais apenas.
- **`src/lib/permissions.ts` é importado pelo middleware (edge):** não pode depender de banco, `next/headers` nem React.
- **Nenhuma consulta sem escopo:** toda query filtra `rede_id` e, para não-admin, `unidade_id` ou `profissional_id` (médico).
- **Server actions:** `"use server"`, assinatura `(estado: EstadoAcao, formData: FormData) => Promise<EstadoAcao>`, helpers `ok/erro/campo` de `src/lib/actions/helpers.ts`, `revalidatePath` após mutação.
- **UI:** verde `#0E7C66` (`variant="primary"`) só na ação primária da tela; usar componentes de `src/components/ui/*` (Field/Input/Textarea/Badge/Card/Aviso/EstadoVazio/FormDialog).

## File Structure

```
supabase/migrations/
  0004_prontuario.sql            # CREATE: enum tipo_documento + 4 tabelas (Task 1)
  0005_prontuario_rls.sql        # RLS policies para o Supabase (Task 2)
src/db/schema.ts                 # +prontuarioAnotacoes, +prontuarioAnotacaoVersoes, +prontuarioDocumentos, +prontuarioAnexos, +enum, +types (Task 1)
src/lib/permissions.ts           # +5 ações prontuario.*, +ROTAS_PROTEGIDAS /atendimento e /prontuario (Task 3)
src/lib/data/prontuario.ts       # escopo + queries de anotações (Task 4)
src/lib/actions/prontuario.ts    # salvarAnotacao, editarAnotacao (Task 5)
src/lib/actions/agendamentos.ts  # −registrarAtendimento, −iniciarAtendimento (Task 6)
src/components/prontuario/
  form-anotacao.tsx              # client: form de anotação (Task 6)
  nova-anotacao-dialog.tsx       # client: anotação avulsa na ficha (Task 7)
  editar-anotacao-dialog.tsx     # client: edição dentro da janela (Task 7)
  anotacao-card.tsx              # server-safe: exibe anotação + versões (Task 7)
  secao-prontuario.tsx           # server: seção Prontuário na ficha (Task 7)
src/app/(app)/atendimento/[consultaId]/page.tsx   # tela de atendimento (Task 6)
src/app/(app)/inicio/page.tsx    # botão vira link (Task 6)
src/app/(app)/pacientes/[id]/page.tsx  # +seção Prontuário (Task 7)
```

Responsibilities: `data/prontuario.ts` é a única porta de leitura (escopo aplicado dentro); `actions/prontuario.ts` valida + escreve; componentes em `components/prontuario/` não consultam banco (recebem dados prontos), exceto `secao-prontuario.tsx` que é um server component de composição.

---

### Task 1: Migration 0004 + schema Drizzle

**Files:**
- Create: `supabase/migrations/0004_prontuario.sql`
- Modify: `src/db/schema.ts` (inserir após o bloco `agendamentos`, antes dos exports de tipos)

**Interfaces:**
- Consumes: nada.
- Produces (usado por Tasks 4–8): tabelas `prontuario_anotacoes`, `prontuario_anotacao_versoes`, `prontuario_documentos`, `prontuario_anexos` no banco local e os exports Drizzle `prontuarioAnotacoes`, `prontuarioAnotacaoVersoes`, `prontuarioDocumentos`, `prontuarioAnexos` + tipos `ProntuarioAnotacao`, `ProntuarioAnotacaoVersao`, `ProntuarioDocumento`, `ProntuarioAnexo`.

- [ ] **Step 1: Criar `supabase/migrations/0004_prontuario.sql`**

```sql
-- Vitalia Care — Prontuário (Fase 1)
-- Tabelas clínicas. Enum e tabelas de receitas/anexos ficam prontos para as
-- Fases 3–4; nesta fase só anotações têm UI.

create type tipo_documento as enum ('receita', 'atestado');

create table prontuario_anotacoes (
  id uuid primary key default gen_random_uuid(),
  rede_id uuid not null references redes(id),
  unidade_id uuid not null references unidades(id),
  paciente_id uuid not null references pacientes(id),
  consulta_id uuid references agendamentos(id),
  autor_id uuid not null references usuarios_perfis(id),
  queixa text not null default '',
  observacao text not null default '',
  conduta text not null default '',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  editavel_ate timestamptz not null default now() + interval '24 hours'
);

create index idx_anotacoes_paciente on prontuario_anotacoes(paciente_id);
create index idx_anotacoes_consulta on prontuario_anotacoes(consulta_id);

create table prontuario_anotacao_versoes (
  id uuid primary key default gen_random_uuid(),
  anotacao_id uuid not null references prontuario_anotacoes(id) on delete cascade,
  versao integer not null,
  queixa text not null default '',
  observacao text not null default '',
  conduta text not null default '',
  autor_id uuid not null references usuarios_perfis(id),
  criado_em timestamptz not null default now(),
  unique (anotacao_id, versao)
);

create table prontuario_documentos (
  id uuid primary key default gen_random_uuid(),
  rede_id uuid not null references redes(id),
  unidade_id uuid not null references unidades(id),
  paciente_id uuid not null references pacientes(id),
  consulta_id uuid references agendamentos(id),
  autor_id uuid not null references usuarios_perfis(id),
  tipo tipo_documento not null,
  conteudo jsonb not null,
  criado_em timestamptz not null default now()
);

create table prontuario_anexos (
  id uuid primary key default gen_random_uuid(),
  rede_id uuid not null references redes(id),
  unidade_id uuid not null references unidades(id),
  paciente_id uuid not null references pacientes(id),
  anotacao_id uuid references prontuario_anotacoes(id),
  autor_id uuid not null references usuarios_perfis(id),
  nome_original text not null,
  mime_type text not null,
  tamanho_bytes integer not null,
  caminho text not null,
  criado_em timestamptz not null default now()
);
```

- [ ] **Step 2: Adicionar ao `src/db/schema.ts`** (após o bloco `agendamentos`, linha ~154; `sql` já precisa entrar no import de `drizzle-orm`)

Adicionar ao import existente de `drizzle-orm/pg-core`: `json` não é necessário; adicionar `import { sql } from "drizzle-orm";` (novo import) e o enum + tabelas:

```ts
export const tipoDocumentoEnum = pgEnum("tipo_documento", [
  "receita",
  "atestado",
]);

/* ---------- Prontuário ---------- */

export const prontuarioAnotacoes = pgTable("prontuario_anotacoes", {
  id: uuid("id").primaryKey().defaultRandom(),
  redeId: uuid("rede_id")
    .notNull()
    .references(() => redes.id),
  unidadeId: uuid("unidade_id")
    .notNull()
    .references(() => unidades.id),
  pacienteId: uuid("paciente_id")
    .notNull()
    .references(() => pacientes.id),
  consultaId: uuid("consulta_id").references(() => agendamentos.id),
  autorId: uuid("autor_id")
    .notNull()
    .references(() => usuariosPerfis.id),
  queixa: text("queixa").notNull().default(""),
  observacao: text("observacao").notNull().default(""),
  conduta: text("conduta").notNull().default(""),
  criadoEm: timestamp("criado_em", { withTimezone: true })
    .notNull()
    .defaultNow(),
  atualizadoEm: timestamp("atualizado_em", { withTimezone: true })
    .notNull()
    .defaultNow(),
  editavelAte: timestamp("editavel_ate", { withTimezone: true })
    .notNull()
    .default(sql`now() + interval '24 hours'`),
});

export const prontuarioAnotacaoVersoes = pgTable(
  "prontuario_anotacao_versoes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    anotacaoId: uuid("anotacao_id")
      .notNull()
      .references(() => prontuarioAnotacoes.id, { onDelete: "cascade" }),
    versao: integer("versao").notNull(),
    queixa: text("queixa").notNull().default(""),
    observacao: text("observacao").notNull().default(""),
    conduta: text("conduta").notNull().default(""),
    autorId: uuid("autor_id")
      .notNull()
      .references(() => usuariosPerfis.id),
    criadoEm: timestamp("criado_em", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [unique("versao_unica_por_anotacao").on(t.anotacaoId, t.versao)],
);

export const prontuarioDocumentos = pgTable("prontuario_documentos", {
  id: uuid("id").primaryKey().defaultRandom(),
  redeId: uuid("rede_id")
    .notNull()
    .references(() => redes.id),
  unidadeId: uuid("unidade_id")
    .notNull()
    .references(() => unidades.id),
  pacienteId: uuid("paciente_id")
    .notNull()
    .references(() => pacientes.id),
  consultaId: uuid("consulta_id").references(() => agendamentos.id),
  autorId: uuid("autor_id")
    .notNull()
    .references(() => usuariosPerfis.id),
  tipo: tipoDocumentoEnum("tipo").notNull(),
  conteudo: jsonb("conteudo").notNull(),
  criadoEm: timestamp("criado_em", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const prontuarioAnexos = pgTable("prontuario_anexos", {
  id: uuid("id").primaryKey().defaultRandom(),
  redeId: uuid("rede_id")
    .notNull()
    .references(() => redes.id),
  unidadeId: uuid("unidade_id")
    .notNull()
    .references(() => unidades.id),
  pacienteId: uuid("paciente_id")
    .notNull()
    .references(() => pacientes.id),
  anotacaoId: uuid("anotacao_id").references(() => prontuarioAnotacoes.id),
  autorId: uuid("autor_id")
    .notNull()
    .references(() => usuariosPerfis.id),
  nomeOriginal: text("nome_original").notNull(),
  mimeType: text("mime_type").notNull(),
  tamanhoBytes: integer("tamanho_bytes").notNull(),
  caminho: text("caminho").notNull(),
  criadoEm: timestamp("criado_em", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
```

Ajustar os imports do topo de `schema.ts`:
- de `drizzle-orm` (novo import): `import { sql } from "drizzle-orm";`
- de `drizzle-orm/pg-core`: adicionar `jsonb` e `unique` à lista existente.

E os tipos no fim do arquivo:

```ts
export type ProntuarioAnotacao = typeof prontuarioAnotacoes.$inferSelect;
export type ProntuarioAnotacaoVersao = typeof prontuarioAnotacaoVersoes.$inferSelect;
export type ProntuarioDocumento = typeof prontuarioDocumentos.$inferSelect;
export type ProntuarioAnexo = typeof prontuarioAnexos.$inferSelect;
```

- [ ] **Step 3: Aplicar no banco local**

Run: `npx drizzle-kit push --force`
Expected: "Changes applied" — 4 tabelas + enum criados em `vitalia_db`.

- [ ] **Step 4: Verificar**

Run: `npm run typecheck` (esperado: PASS — o arquivo novo não é importado ainda) e `node -e "const{Pool}=require('pg');const p=new Pool({connectionString:'postgresql://postgres:postgres@127.0.0.1:5432/vitalia_db'});p.query(\"select table_name from information_schema.tables where table_name like 'prontuario%' order by 1\").then(r=>{console.log(r.rows.map(x=>x.table_name).join(', '));return p.end()})"`
Expected: `prontuario_anotacao_versoes, prontuario_anexos, prontuario_anotacoes, prontuario_documentos`

**Checkpoint:** tabelas no banco, `typecheck` limpo.

---

### Task 2: Migration 0005 (RLS para o Supabase)

**Files:**
- Create: `supabase/migrations/0005_prontuario_rls.sql`

**Interfaces:**
- Consumes: helpers `jwt_texto/usuario_atual/rede_atual/unidade_atual/perfil_atual/profissional_atual` de `0002_rls.sql`.
- Produces: nada em runtime local (RLS só vale no Supabase). Documentação do caminho de migração.

- [ ] **Step 1: Criar `supabase/migrations/0005_prontuario_rls.sql`**

```sql
-- Vitalia Care — RLS do prontuário
-- Mesmos helpers e eixos do 0002_rls.sql: REDE (tenant), UNIDADE e a regra
-- especial do profissional (só a própria agenda). Requer os claims
-- rede_id, unidade_id e perfil no JWT (Custom Access Token Hook).

-- ---------------------------------------------------------------------------
-- prontuario_anotacoes
-- ---------------------------------------------------------------------------

alter table public.prontuario_anotacoes enable row level security;

create policy anotacoes_leitura on public.prontuario_anotacoes
for select using (
  (public.perfil_atual() = 'admin_rede'
    and rede_id = public.rede_atual())
  or (public.perfil_atual() = 'gestor_unidade'
    and rede_id = public.rede_atual()
    and unidade_id = public.unidade_atual())
  or (public.perfil_atual() = 'medico'
    and rede_id = public.rede_atual()
    and (
      exists (select 1 from public.agendamentos a
        where a.id = prontuario_anotacoes.consulta_id
          and a.profissional_id = public.profissional_atual())
      or (prontuario_anotacoes.consulta_id is null
        and exists (select 1 from public.agendamentos a2
          where a2.paciente_id = prontuario_anotacoes.paciente_id
            and a2.profissional_id = public.profissional_atual()))
      or prontuario_anotacoes.autor_id = public.usuario_atual()
    ))
);

create policy anotacoes_insercao on public.prontuario_anotacoes
for insert with check (
  public.perfil_atual() = 'medico'
  and rede_id = public.rede_atual()
  and (
    consulta_id is null
    or exists (select 1 from public.agendamentos a
      where a.id = prontuario_anotacoes.consulta_id
        and a.rede_id = public.rede_atual()
        and a.profissional_id = public.profissional_atual())
  )
);

create policy anotacoes_edicao on public.prontuario_anotacoes
for update using (
  autor_id = public.usuario_atual() and now() < editavel_ate
) with check (
  autor_id = public.usuario_atual() and now() < editavel_ate
);

-- Sem policy de delete: anotação é permanente (correção = nova anotação).

-- ---------------------------------------------------------------------------
-- prontuario_anotacao_versoes — visíveis a quem lê a anotação-mãe
-- (o predicado repete o da anotações: referenciar a tabela-mãe aqui não
-- recursa, porque a policy de anotacoes não toca em versoes)
-- ---------------------------------------------------------------------------

alter table public.prontuario_anotacao_versoes enable row level security;

create policy versoes_leitura on public.prontuario_anotacao_versoes
for select using (
  exists (
    select 1 from public.prontuario_anotacoes pa
    where pa.id = prontuario_anotacao_versoes.anotacao_id
      and (
        (public.perfil_atual() = 'admin_rede'
          and pa.rede_id = public.rede_atual())
        or (public.perfil_atual() = 'gestor_unidade'
          and pa.rede_id = public.rede_atual()
          and pa.unidade_id = public.unidade_atual())
        or (public.perfil_atual() = 'medico'
          and pa.rede_id = public.rede_atual()
          and (
            exists (select 1 from public.agendamentos a
              where a.id = pa.consulta_id
                and a.profissional_id = public.profissional_atual())
            or (pa.consulta_id is null
              and exists (select 1 from public.agendamentos a2
                where a2.paciente_id = pa.paciente_id
                  and a2.profissional_id = public.profissional_atual()))
            or pa.autor_id = public.usuario_atual()
          ))
      )
  )
);

-- Insert/update/delete em versões: nenhuma policy (só o backend com service
-- role escreve snapshots; o app nunca edita versão).

-- ---------------------------------------------------------------------------
-- prontuario_documentos — leitura como anotações; escrita só médico
-- ---------------------------------------------------------------------------

alter table public.prontuario_documentos enable row level security;

create policy documentos_leitura on public.prontuario_documentos
for select using (
  (public.perfil_atual() = 'admin_rede'
    and rede_id = public.rede_atual())
  or (public.perfil_atual() = 'gestor_unidade'
    and rede_id = public.rede_atual()
    and unidade_id = public.unidade_atual())
  or (public.perfil_atual() = 'medico'
    and rede_id = public.rede_atual()
    and (
      consulta_id is null
      or exists (select 1 from public.agendamentos a
        where a.id = prontuario_documentos.consulta_id
          and a.profissional_id = public.profissional_atual())
    ))
);

create policy documentos_insercao on public.prontuario_documentos
for insert with check (
  public.perfil_atual() = 'medico'
  and rede_id = public.rede_atual()
  and (
    consulta_id is null
    or exists (select 1 from public.agendamentos a
      where a.id = prontuario_documentos.consulta_id
        and a.rede_id = public.rede_atual()
        and a.profissional_id = public.profissional_atual())
  )
);

-- Sem policy de update/delete: documento gerado é permanente.

-- ---------------------------------------------------------------------------
-- prontuario_anexos
-- ---------------------------------------------------------------------------

alter table public.prontuario_anexos enable row level security;

create policy anexos_leitura on public.prontuario_anexos
for select using (
  (public.perfil_atual() = 'admin_rede'
    and rede_id = public.rede_atual())
  or (public.perfil_atual() = 'gestor_unidade'
    and rede_id = public.rede_atual()
    and unidade_id = public.unidade_atual())
  or (public.perfil_atual() = 'medico'
    and rede_id = public.rede_atual()
    and (
      exists (select 1 from public.agendamentos a
        join public.prontuario_anotacoes pa on pa.consulta_id = a.id
        where pa.id = prontuario_anexos.anotacao_id
          and a.profissional_id = public.profissional_atual())
      or (anotacao_id is null
        and exists (select 1 from public.agendamentos a2
          where a2.paciente_id = prontuario_anexos.paciente_id
            and a2.profissional_id = public.profissional_atual()))
    ))
);

create policy anexos_insercao on public.prontuario_anexos
for insert with check (
  public.perfil_atual() = 'medico'
  and rede_id = public.rede_atual()
);

create policy anexos_exclusao on public.prontuario_anexos
for delete using (
  autor_id = public.usuario_atual()
  and (
    (anotacao_id is null
      and now() < criado_em + interval '24 hours')
    or exists (select 1 from public.prontuario_anotacoes pa
      where pa.id = prontuario_anexos.anotacao_id
        and pa.autor_id = public.usuario_atual()
        and now() < pa.editavel_ate)
  )
);
```

- [ ] **Step 2: Verificar**

Run: `npm run typecheck`
Expected: PASS (nenhum código novo importado). O arquivo só roda no Supabase (passo 1 da migração do README); local não executa.

**Checkpoint:** migration criada; ordem de execução documentada: 0001 → 0002 → 0003 → 0004 → 0005.

---

### Task 3: Permissões `prontuario.*`

**Files:**
- Modify: `src/lib/permissions.ts`

**Interfaces:**
- Consumes: nada.
- Produces (Tasks 4–8 e fases futuras): ações `"prontuario.ver" | "prontuario.anotar" | "prontuario.ficha_editar" | "prontuario.anexar" | "prontuario.documentar"` na union `Acao` e na matriz; rotas `/atendimento` e `/prontuario` em `ROTAS_PROTEGIDAS`.

- [ ] **Step 1: Estender a union `Acao`** — adicionar ao fim do type (antes de `"configuracoes.ver"` ou onde houver lugar lógico):

```ts
  | "prontuario.ver"
  | "prontuario.anotar"
  | "prontuario.ficha_editar"
  | "prontuario.anexar"
  | "prontuario.documentar"
```

- [ ] **Step 2: Linhas na `MATRIZ_PERMISSOES`** — adicionar antes de `"configuracoes.ver": PERFIS,`:

```ts
  // Prontuário: leitura para quem cuida do cuidado; escrita só do médico
  // (o autor das anotações). Recepção não vê conteúdo clínico (LGPD).
  "prontuario.ver": ["admin_rede", "gestor_unidade", "medico"],
  "prontuario.anotar": ["medico"],
  "prontuario.ficha_editar": ["medico"],
  "prontuario.anexar": ["medico"],
  "prontuario.documentar": ["medico"],
```

- [ ] **Step 3: Rotas protegidas** — adicionar ao `ROTAS_PROTEGIDAS`:

```ts
  { prefixo: "/atendimento", acao: "prontuario.ver" },
  { prefixo: "/prontuario", acao: "prontuario.ver" },
```

- [ ] **Step 4: Verificar**

Run: `npm run typecheck`
Expected: PASS. (O middleware passa a bloquear `/atendimento` para não-médicos: recepção/gestor/admin caem em `/sem-acesso` — será re-verificado na navegação da Task 8.)

**Checkpoint:** matriz compilando com as 5 ações novas.

---

### Task 4: Data layer `src/lib/data/prontuario.ts`

**Files:**
- Create: `src/lib/data/prontuario.ts`

**Interfaces:**
- Consumes: `db`, tabelas de `@/db/schema`, `Sessao` de `@/lib/auth/server` (Task 1).
- Produces (Tasks 5–8):
  - `podeVerProntuarioPaciente(sessao: Sessao, pacienteId: string): Promise<boolean>`
  - `buscarConsultaParaAtendimento(sessao: Sessao, consultaId: string): Promise<ConsultaAtendimento | null>`
  - `anotacaoDaConsulta(sessao: Sessao, consultaId: string): Promise<AnotacaoProntuario | null>`
  - `anotacoesDoPaciente(sessao: Sessao, pacienteId: string): Promise<AnotacaoProntuario[]>`
  - `versoesDasAnotacoes(sessao: Sessao, anotacaoIds: string[]): Promise<VersaoProntuario[]>`
  - types `ConsultaAtendimento`, `AnotacaoProntuario`, `VersaoProntuario`

- [ ] **Step 1: Criar o arquivo**

```ts
import { and, desc, eq, inArray } from "drizzle-orm";

import { db } from "@/db";
import {
  agendamentos,
  pacientes,
  prontuarioAnotacaoVersoes,
  prontuarioAnotacoes,
  profissionais,
  unidades,
  usuariosPerfis,
} from "@/db/schema";
import type { Sessao } from "@/lib/auth/server";

export type ConsultaAtendimento = {
  id: string;
  iniciaEm: Date;
  status: string;
  duracaoMinutos: number;
  tipo: string;
  motivo: string | null;
  pacienteId: string;
  pacienteNome: string;
  profissionalNome: string;
  unidadeNome: string;
};

export type AnotacaoProntuario = {
  id: string;
  pacienteId: string;
  consultaId: string | null;
  autorId: string;
  autorNome: string;
  queixa: string;
  observacao: string;
  conduta: string;
  criadoEm: Date;
  atualizadoEm: Date;
  editavelAte: Date;
};

export type VersaoProntuario = {
  id: string;
  anotacaoId: string;
  versao: number;
  queixa: string;
  observacao: string;
  conduta: string;
  criadoEm: Date;
};

/**
 * Escopo de leitura do prontuário:
 * admin_rede → rede; gestor → unidade; médico → pacientes com consulta
 * registrada no profissional dele (qualquer status).
 */
export async function podeVerProntuarioPaciente(
  sessao: Sessao,
  pacienteId: string,
): Promise<boolean> {
  if (sessao.perfil === "admin_rede") {
    const [linha] = await db
      .select({ id: pacientes.id })
      .from(pacientes)
      .where(
        and(eq(pacientes.id, pacienteId), eq(pacientes.redeId, sessao.redeId)),
      )
      .limit(1);
    return Boolean(linha);
  }

  if (sessao.perfil === "gestor_unidade") {
    const [linha] = await db
      .select({ id: pacientes.id })
      .from(pacientes)
      .where(
        and(
          eq(pacientes.id, pacienteId),
          eq(pacientes.redeId, sessao.redeId),
          eq(pacientes.unidadeId, sessao.unidadeId ?? ""),
        ),
      )
      .limit(1);
    return Boolean(linha);
  }

  if (!sessao.profissionalId) return false;
  const [consulta] = await db
    .select({ id: agendamentos.id })
    .from(agendamentos)
    .where(
      and(
        eq(agendamentos.redeId, sessao.redeId),
        eq(agendamentos.pacienteId, pacienteId),
        eq(agendamentos.profissionalId, sessao.profissionalId),
      ),
    )
    .limit(1);
  return Boolean(consulta);
}

export async function buscarConsultaParaAtendimento(
  sessao: Sessao,
  consultaId: string,
): Promise<ConsultaAtendimento | null> {
  if (!sessao.profissionalId) return null;
  const [linha] = await db
    .select({
      id: agendamentos.id,
      iniciaEm: agendamentos.iniciaEm,
      status: agendamentos.status,
      duracaoMinutos: agendamentos.duracaoMinutos,
      tipo: agendamentos.tipo,
      motivo: agendamentos.motivo,
      pacienteId: pacientes.id,
      pacienteNome: pacientes.nome,
      profissionalNome: profissionais.nome,
      unidadeNome: unidades.nome,
    })
    .from(agendamentos)
    .innerJoin(pacientes, eq(pacientes.id, agendamentos.pacienteId))
    .innerJoin(unidades, eq(unidades.id, agendamentos.unidadeId))
    .innerJoin(profissionais, eq(profissionais.id, agendamentos.profissionalId))
    .where(
      and(
        eq(agendamentos.id, consultaId),
        eq(agendamentos.redeId, sessao.redeId),
        eq(agendamentos.profissionalId, sessao.profissionalId),
      ),
    )
    .limit(1);
  return linha ?? null;
}

export async function anotacaoDaConsulta(
  sessao: Sessao,
  consultaId: string,
): Promise<AnotacaoProntuario | null> {
  const [linha] = await db
    .select({
      id: prontuarioAnotacoes.id,
      pacienteId: prontuarioAnotacoes.pacienteId,
      consultaId: prontuarioAnotacoes.consultaId,
      autorId: prontuarioAnotacoes.autorId,
      autorNome: usuariosPerfis.nome,
      queixa: prontuarioAnotacoes.queixa,
      observacao: prontuarioAnotacoes.observacao,
      conduta: prontuarioAnotacoes.conduta,
      criadoEm: prontuarioAnotacoes.criadoEm,
      atualizadoEm: prontuarioAnotacoes.atualizadoEm,
      editavelAte: prontuarioAnotacoes.editavelAte,
    })
    .from(prontuarioAnotacoes)
    .innerJoin(usuariosPerfis, eq(usuariosPerfis.id, prontuarioAnotacoes.autorId))
    .where(
      and(
        eq(prontuarioAnotacoes.consultaId, consultaId),
        eq(prontuarioAnotacoes.redeId, sessao.redeId),
      ),
    )
    .orderBy(desc(prontuarioAnotacoes.criadoEm))
    .limit(1);
  return linha ?? null;
}

export async function anotacoesDoPaciente(
  sessao: Sessao,
  pacienteId: string,
): Promise<AnotacaoProntuario[]> {
  if (!(await podeVerProntuarioPaciente(sessao, pacienteId))) return [];
  return db
    .select({
      id: prontuarioAnotacoes.id,
      pacienteId: prontuarioAnotacoes.pacienteId,
      consultaId: prontuarioAnotacoes.consultaId,
      autorId: prontuarioAnotacoes.autorId,
      autorNome: usuariosPerfis.nome,
      queixa: prontuarioAnotacoes.queixa,
      observacao: prontuarioAnotacoes.observacao,
      conduta: prontuarioAnotacoes.conduta,
      criadoEm: prontuarioAnotacoes.criadoEm,
      atualizadoEm: prontuarioAnotacoes.atualizadoEm,
      editavelAte: prontuarioAnotacoes.editavelAte,
    })
    .from(prontuarioAnotacoes)
    .innerJoin(usuariosPerfis, eq(usuariosPerfis.id, prontuarioAnotacoes.autorId))
    .where(
      and(
        eq(prontuarioAnotacoes.pacienteId, pacienteId),
        eq(prontuarioAnotacoes.redeId, sessao.redeId),
      ),
    )
    .orderBy(desc(prontuarioAnotacoes.criadoEm));
}

export async function versoesDasAnotacoes(
  sessao: Sessao,
  anotacaoIds: string[],
): Promise<VersaoProntuario[]> {
  if (anotacaoIds.length === 0) return [];
  const idsValidos: string[] = [];
  const anotacoes = await db
    .select({ id: prontuarioAnotacoes.id, pacienteId: prontuarioAnotacoes.pacienteId })
    .from(prontuarioAnotacoes)
    .where(inArray(prontuarioAnotacoes.id, anotacaoIds));
  for (const anotacao of anotacoes) {
    if (await podeVerProntuarioPaciente(sessao, anotacao.pacienteId)) {
      idsValidos.push(anotacao.id);
    }
  }
  if (idsValidos.length === 0) return [];
  return db
    .select({
      id: prontuarioAnotacaoVersoes.id,
      anotacaoId: prontuarioAnotacaoVersoes.anotacaoId,
      versao: prontuarioAnotacaoVersoes.versao,
      queixa: prontuarioAnotacaoVersoes.queixa,
      observacao: prontuarioAnotacaoVersoes.observacao,
      conduta: prontuarioAnotacaoVersoes.conduta,
      criadoEm: prontuarioAnotacaoVersoes.criadoEm,
    })
    .from(prontuarioAnotacaoVersoes)
    .where(inArray(prontuarioAnotacaoVersoes.anotacaoId, idsValidos))
    .orderBy(desc(prontuarioAnotacaoVersoes.versao));
}
```

- [ ] **Step 2: Verificar**

Run: `npm run typecheck`
Expected: PASS.

**Checkpoint:** data layer compilando; escopo centralizado em `podeVerProntuarioPaciente`.

---

### Task 5: Server actions `src/lib/actions/prontuario.ts`

**Files:**
- Create: `src/lib/actions/prontuario.ts`

**Interfaces:**
- Consumes: `autorizarAcao` (`@/lib/auth/server`), helpers `campo/ok/erro` (`@/lib/actions/helpers`), `podeVerProntuarioPaciente` (Task 4), tabelas Drizzle (Task 1), `EstadoAcao` (`@/components/ui/form-dialog`).
- Produces (Tasks 6–7): `salvarAnotacao(estado: EstadoAcao, formData: FormData): Promise<EstadoAcao>` e `editarAnotacao(estado: EstadoAcao, formData: FormData): Promise<EstadoAcao>` (assinatura `useActionState`/`FormDialog`).

- [ ] **Step 1: Criar o arquivo**

```ts
"use server";

import { revalidatePath } from "next/cache";
import { and, count, eq, inArray } from "drizzle-orm";

import { db } from "@/db";
import { agendamentos, prontuarioAnotacaoVersoes, prontuarioAnotacoes } from "@/db/schema";
import { campo, erro, ok } from "@/lib/actions/helpers";
import type { EstadoAcao } from "@/components/ui/form-dialog";
import { autorizarAcao } from "@/lib/auth/server";
import { podeVerProntuarioPaciente } from "@/lib/data/prontuario";

const JANELA_EDICAO_MS = 24 * 60 * 60 * 1000; // 24 horas — spec §2

type ConteudoAnotacao = { queixa: string; observacao: string; conduta: string };

function lerConteudo(formData: FormData): ConteudoAnotacao | null {
  const queixa = campo(formData, "queixa");
  const observacao = campo(formData, "observacao");
  const conduta = campo(formData, "conduta");
  if (!queixa && !observacao && !conduta) return null;
  return { queixa, observacao, conduta };
}

function revalidar(pacienteId: string, consultaId: string | null) {
  revalidatePath(`/pacientes/${pacienteId}`);
  if (consultaId) revalidatePath(`/atendimento/${consultaId}`);
  revalidatePath("/inicio");
  revalidatePath("/agenda");
}

/**
 * Registra uma anotação (por consulta ou avulsa). Se vinculada a consulta
 * agendada/confirmada do médico, marca a consulta como atendida no primeiro
 * salvamento — spec §5.1.
 */
export async function salvarAnotacao(
  _estado: EstadoAcao,
  formData: FormData,
): Promise<EstadoAcao> {
  const autorizacao = await autorizarAcao("prontuario.anotar");
  if (!autorizacao.ok) return erro(autorizacao.erro);
  const sessao = autorizacao.sessao;

  const pacienteId = campo(formData, "pacienteId");
  const consultaId = campo(formData, "consultaId") || null;
  const conteudo = lerConteudo(formData);

  if (!pacienteId) return erro("Paciente não identificado.");
  if (!conteudo) {
    return erro("Escreva a queixa, a observação ou a conduta antes de salvar.");
  }

  let unidadeId = sessao.unidadeId;

  if (consultaId) {
    if (!sessao.profissionalId) return erro("Perfil sem profissional vinculado.");
    const [consulta] = await db
      .select({
        id: agendamentos.id,
        status: agendamentos.status,
        pacienteId: agendamentos.pacienteId,
        unidadeId: agendamentos.unidadeId,
      })
      .from(agendamentos)
      .where(
        and(
          eq(agendamentos.id, consultaId),
          eq(agendamentos.redeId, sessao.redeId),
          eq(agendamentos.profissionalId, sessao.profissionalId),
        ),
      )
      .limit(1);
    if (!consulta) return erro("Esta consulta não está na sua agenda.");
    if (consulta.pacienteId !== pacienteId) {
      return erro("Este paciente não pertence à consulta informada.");
    }
    unidadeId = consulta.unidadeId;
  }

  if (!unidadeId) return erro("Não foi possível identificar a unidade do registro.");
  if (!(await podeVerProntuarioPaciente(sessao, pacienteId))) {
    return erro("Este paciente não está no seu escopo.");
  }

  const agora = new Date();
  await db.insert(prontuarioAnotacoes).values({
    redeId: sessao.redeId,
    unidadeId,
    pacienteId,
    consultaId,
    autorId: sessao.id,
    queixa: conteudo.queixa,
    observacao: conteudo.observacao,
    conduta: conteudo.conduta,
    criadoEm: agora,
    atualizadoEm: agora,
    editavelAte: new Date(agora.getTime() + JANELA_EDICAO_MS),
  });

  if (consultaId) {
    await db
      .update(agendamentos)
      .set({ status: "atendido" })
      .where(
        and(
          eq(agendamentos.id, consultaId),
          eq(agendamentos.profissionalId, sessao.profissionalId ?? ""),
          inArray(agendamentos.status, ["agendado", "confirmado"]),
        ),
      );
  }

  revalidar(pacienteId, consultaId);
  return ok("Anotação registrada no prontuário.");
}

/**
 * Edita uma anotação dentro da janela de 24h do autor. Grava snapshot do
 * conteúdo anterior em prontuario_anotacao_versoes e renova a janela — spec §2.
 */
export async function editarAnotacao(
  _estado: EstadoAcao,
  formData: FormData,
): Promise<EstadoAcao> {
  const autorizacao = await autorizarAcao("prontuario.anotar");
  if (!autorizacao.ok) return erro(autorizacao.erro);
  const sessao = autorizacao.sessao;

  const anotacaoId = campo(formData, "anotacaoId");
  const conteudo = lerConteudo(formData);

  if (!anotacaoId) return erro("Anotação não identificada.");
  if (!conteudo) {
    return erro("Escreva a queixa, a observação ou a conduta antes de salvar.");
  }

  const [anotacao] = await db
    .select()
    .from(prontuarioAnotacoes)
    .where(
      and(
        eq(prontuarioAnotacoes.id, anotacaoId),
        eq(prontuarioAnotacoes.redeId, sessao.redeId),
      ),
    )
    .limit(1);

  if (!anotacao) return erro("Anotação não encontrada.");
  if (anotacao.autorId !== sessao.id) {
    return erro("Só o autor pode editar a anotação.");
  }
  if (anotacao.editavelAte.getTime() <= Date.now()) {
    return erro(
      "A janela de 24 horas expirou. Registre uma nova anotação para corrigir.",
    );
  }

  const [contagem] = await db
    .select({ total: count() })
    .from(prontuarioAnotacaoVersoes)
    .where(eq(prontuarioAnotacaoVersoes.anotacaoId, anotacaoId));

  await db.insert(prontuarioAnotacaoVersoes).values({
    anotacaoId,
    versao: Number(contagem?.total ?? 0) + 1,
    queixa: anotacao.queixa,
    observacao: anotacao.observacao,
    conduta: anotacao.conduta,
    autorId: sessao.id,
    criadoEm: new Date(),
  });

  const agora = new Date();
  await db
    .update(prontuarioAnotacoes)
    .set({
      queixa: conteudo.queixa,
      observacao: conteudo.observacao,
      conduta: conteudo.conduta,
      atualizadoEm: agora,
      editavelAte: new Date(agora.getTime() + JANELA_EDICAO_MS),
    })
    .where(eq(prontuarioAnotacoes.id, anotacaoId));

  revalidar(anotacao.pacienteId, anotacao.consultaId);
  return ok("Anotação atualizada; a versão anterior ficou no histórico.");
}
```

- [ ] **Step 2: Verificar**

Run: `npm run typecheck`
Expected: PASS.

**Checkpoint:** actions compilando com escopo duplo (perfil + paciente) e janela de 24h.

---

### Task 6: Tela de atendimento + dialog de edição + link "Iniciar atendimento"

**Files:**
- Create: `src/components/prontuario/form-anotacao.tsx`
- Create: `src/components/prontuario/editar-anotacao-dialog.tsx`
- Create: `src/app/(app)/atendimento/[consultaId]/page.tsx`
- Modify: `src/app/(app)/inicio/page.tsx:202-213` (form → Link)
- Modify: `src/lib/actions/agendamentos.ts` (remover `registrarAtendimento` e `iniciarAtendimento`, linhas ~120-123 e ~135-165)

**Interfaces:**
- Consumes: `salvarAnotacao`, `editarAnotacao` (Task 5), `buscarConsultaParaAtendimento`, `anotacaoDaConsulta` (Task 4), `exigirPermissao` (`@/lib/auth/server`), `Field/Textarea` (`@/components/ui/form`), `Aviso` (`@/components/ui/feedback`).
- Produces: componentes `FormAnotacao` e `EditarAnotacaoDialog` (Task 7 reusa o dialog no card da ficha); rota `/atendimento/[consultaId]`.

- [ ] **Step 1: Criar `src/components/prontuario/form-anotacao.tsx`**

```tsx
"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";

import { Aviso } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/form";
import type { EstadoAcao } from "@/components/ui/form-dialog";

type Props = {
  acao: (estado: EstadoAcao, formData: FormData) => Promise<EstadoAcao>;
  pacienteId: string;
  consultaId?: string | null;
  anotacao?: {
    id: string;
    queixa: string;
    observacao: string;
    conduta: string;
  } | null;
  rotuloBotao?: string;
};

/**
 * Formulário da anotação clínica. No atendimento entra como formulário de
 * criação; a edição usa `EditarAnotacaoDialog` (Task 7) para herdar o
 * comportamento de dialog do resto do app.
 */
export function FormAnotacao({
  acao,
  pacienteId,
  consultaId = null,
  anotacao = null,
  rotuloBotao = "Registrar anotação",
}: Props) {
  const [estado, formAction, enviando] = useActionState(acao, {} as EstadoAcao);
  const editando = Boolean(anotacao);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="pacienteId" value={pacienteId} />
      {consultaId ? (
        <input type="hidden" name="consultaId" value={consultaId} />
      ) : null}
      {anotacao ? (
        <input type="hidden" name="anotacaoId" value={anotacao.id} />
      ) : null}

      <Field
        label="Queixa principal"
        htmlFor="queixa"
        ajuda="O que o paciente relatou, nas palavras dele."
      >
        <Textarea
          id="queixa"
          name="queixa"
          rows={2}
          defaultValue={anotacao?.queixa ?? ""}
          placeholder="Ex.: Dor lombar há três dias, piora ao levantar peso."
        />
      </Field>

      <Field label="Observação do exame" htmlFor="observacao">
        <Textarea
          id="observacao"
          name="observacao"
          rows={4}
          defaultValue={anotacao?.observacao ?? ""}
          placeholder="Sinais vitais, achados do exame físico, o que foi verificado."
        />
      </Field>

      <Field
        label="Conduta"
        htmlFor="conduta"
        ajuda="O que foi orientado, prescrito ou encaminhado."
      >
        <Textarea
          id="conduta"
          name="conduta"
          rows={3}
          defaultValue={anotacao?.conduta ?? ""}
          placeholder="Ex.: Meloxicam 15 mg por 5 dias; retorno em 2 semanas."
        />
      </Field>

      {estado.ok && estado.mensagem ? (
        <Aviso tom="sucesso">{estado.mensagem}</Aviso>
      ) : null}
      {estado.erro ? (
        <Aviso tom="erro" titulo="Não foi possível salvar">
          {estado.erro}
        </Aviso>
      ) : null}

      <div className="flex justify-end">
        <Button type="submit" variant="primary" size="md" disabled={enviando}>
          {enviando ? <Loader2 className="animate-spin" /> : null}
          {editando ? "Salvar alteração" : rotuloBotao}
        </Button>
      </div>
    </form>
  );
}
```

- [ ] **Step 2: Criar `src/components/prontuario/editar-anotacao-dialog.tsx`**

```tsx
"use client";

import { editarAnotacao } from "@/lib/actions/prontuario";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field, Textarea } from "@/components/ui/form";

type Props = {
  anotacaoId: string;
  queixa: string;
  observacao: string;
  conduta: string;
};

/** Edição do autor dentro da janela de 24h — spec §2. */
export function EditarAnotacaoDialog({
  anotacaoId,
  queixa,
  observacao,
  conduta,
}: Props) {
  return (
    <FormDialog
      acao={editarAnotacao}
      rotuloBotao="Editar"
      titulo="Editar anotação"
      descricao="Você tem 24 horas desde a última gravação. A versão anterior fica no histórico da anotação."
      rotuloSubmit="Salvar alteração"
      largura="max-w-xl"
    >
      <input type="hidden" name="anotacaoId" value={anotacaoId} />

      <Field label="Queixa principal" htmlFor="queixa-edicao">
        <Textarea id="queixa-edicao" name="queixa" rows={2} defaultValue={queixa} />
      </Field>
      <Field label="Observação do exame" htmlFor="observacao-edicao">
        <Textarea
          id="observacao-edicao"
          name="observacao"
          rows={4}
          defaultValue={observacao}
        />
      </Field>
      <Field label="Conduta" htmlFor="conduta-edicao">
        <Textarea id="conduta-edicao" name="conduta" rows={3} defaultValue={conduta} />
      </Field>
    </FormDialog>
  );
}
```

- [ ] **Step 3: Criar `src/app/(app)/atendimento/[consultaId]/page.tsx`**

```tsx
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Stethoscope } from "lucide-react";

import { CabecalhoPagina } from "@/components/app/page-header";
import { EditarAnotacaoDialog } from "@/components/prontuario/editar-anotacao-dialog";
import { FormAnotacao } from "@/components/prontuario/form-anotacao";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { exigirPermissao } from "@/lib/auth/server";
import { salvarAnotacao } from "@/lib/actions/prontuario";
import {
  anotacaoDaConsulta,
  buscarConsultaParaAtendimento,
} from "@/lib/data/prontuario";
import { dataLonga, horaCurta } from "@/lib/format";

export const metadata = { title: "Atendimento" };

const ROTULO_STATUS: Record<string, { rotulo: string; tom: "sucesso" | "destaque" | "neutro" }> = {
  atendido: { rotulo: "Atendido", tom: "sucesso" },
  confirmado: { rotulo: "Confirmado", tom: "destaque" },
  agendado: { rotulo: "Agendado", tom: "neutro" },
};

export default async function AtendimentoPage({
  params,
}: {
  params: Promise<{ consultaId: string }>;
}) {
  // Barreira do prontuário: quem escreve é o médico. O middleware já garantiu
  // prontuario.ver na rota; aqui garantimos prontuario.anotar.
  const sessao = await exigirPermissao("prontuario.anotar");
  const { consultaId } = await params;

  const consulta = await buscarConsultaParaAtendimento(sessao, consultaId);
  if (!consulta) notFound();

  const anotacao = await anotacaoDaConsulta(sessao, consultaId);
  const status = ROTULO_STATUS[consulta.status] ?? ROTULO_STATUS.agendado;
  const podeEditarAnotacao = Boolean(
    anotacao &&
      anotacao.autorId === sessao.id &&
      anotacao.editavelAte.getTime() > Date.now(),
  );

  return (
    <>
      <CabecalhoPagina
        titulo={consulta.pacienteNome}
        descricao={`${consulta.unidadeNome} · ${consulta.profissionalNome}`}
        acoesSecundarias={
          <Button asChild variant="ghost" size="md">
            <Link href="/agenda">
              <ArrowLeft />
              Voltar para a agenda
            </Link>
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2">
              <Stethoscope className="size-5 text-primary" />
              Consulta
            </CardTitle>
            <CardDescription>
              {dataLonga(consulta.iniciaEm)} · {horaCurta(consulta.iniciaEm)} ·{" "}
              {consulta.duracaoMinutos} min ·{" "}
              {consulta.motivo ?? "Consulta de rotina"}
            </CardDescription>
          </div>
          <Badge tom={status.tom}>{status.rotulo}</Badge>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>
              {anotacao ? "Anotação do atendimento" : "Registrar atendimento"}
            </CardTitle>
            <CardDescription>
              {anotacao
                ? "Você pode ajustar por 24 horas depois de salvar; cada alteração guarda a versão anterior."
                : "A consulta é registrada como atendida quando você salva a anotação."}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {anotacao ? (
            <div className="flex flex-col gap-4">
              <dl className="grid gap-4 sm:grid-cols-3">
                <div>
                  <dt className="text-[12px] tracking-[0.04em] text-muted-foreground uppercase">
                    Queixa principal
                  </dt>
                  <dd className="mt-0.5 whitespace-pre-line text-sm">
                    {anotacao.queixa || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[12px] tracking-[0.04em] text-muted-foreground uppercase">
                    Observação do exame
                  </dt>
                  <dd className="mt-0.5 whitespace-pre-line text-sm">
                    {anotacao.observacao || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[12px] tracking-[0.04em] text-muted-foreground uppercase">
                    Conduta
                  </dt>
                  <dd className="mt-0.5 whitespace-pre-line text-sm">
                    {anotacao.conduta || "—"}
                  </dd>
                </div>
              </dl>
              {podeEditarAnotacao ? (
                <div>
                  <EditarAnotacaoDialog
                    anotacaoId={anotacao.id}
                    queixa={anotacao.queixa}
                    observacao={anotacao.observacao}
                    conduta={anotacao.conduta}
                  />
                </div>
              ) : null}
            </div>
          ) : (
            <FormAnotacao
              acao={salvarAnotacao}
              pacienteId={consulta.pacienteId}
              consultaId={consulta.id}
            />
          )}
        </CardContent>
      </Card>
    </>
  );
}
```

> `CardHeader` com dois filhos (div + Badge) segue o padrão `flex justify-between` do `card.tsx` do repo; se o componente local não tiver esse layout, envolva o Badge num `div` próprio dentro do `CardHeader`.

- [ ] **Step 4: Trocar o botão "Iniciar atendimento" em `src/app/(app)/inicio/page.tsx`**

Substituir o bloco (linhas ~202-213):

```tsx
<form action={registrarAtendimento}>
  <input type="hidden" name="agendamentoId" value={proximo.id} />
  <Button type="submit" variant="primary" size="lg">
    <DoorOpen />
    Iniciar atendimento
  </Button>
</form>
```

por:

```tsx
<Button asChild variant="primary" size="lg">
  <Link href={`/atendimento/${proximo.id}`}>
    <DoorOpen />
    Iniciar atendimento
  </Link>
</Button>
```

e o texto ao lado `"Registra a consulta e libera o próximo horário."` → `"Abre a tela de atendimento para registrar a consulta."`. Remover `import { registrarAtendimento } from "@/lib/actions/agendamentos";` (o `Link` e `DoorOpen` já estão importados na página).

- [ ] **Step 5: Remover actions não usadas de `src/lib/actions/agendamentos.ts`**

Remover por completo `registrarAtendimento` (com o comentário acima dele) e `iniciarAtendimento`. A ação `atendimento.iniciar` permanece na matriz de permissões (sem uso neste momento; remoção fica para um cleanup futuro).

- [ ] **Step 6: Verificar**

Run: `npm run typecheck && npm run lint`
Expected: ambos PASS.

Navegação (dev server rodando; Playwright MCP):
1. Login `rafael.moraes@vitaliacare.com.br` / `clinica123` → `/inicio`.
2. Clicar **Iniciar atendimento** → `/atendimento/<id>` com dados da consulta.
3. Preencher queixa/observação/conduta e salvar → mensagem de sucesso; verificar no banco: consulta `atendido` + linha em `prontuario_anotacoes`.

**Checkpoint:** médico consegue registrar atendimento; consulta marca `atendido`.

---

### Task 7: Seção Prontuário na ficha + anotação avulsa

**Files:**
- Create: `src/components/prontuario/nova-anotacao-dialog.tsx`
- Create: `src/components/prontuario/anotacao-card.tsx`
- Create: `src/components/prontuario/secao-prontuario.tsx`
- Modify: `src/app/(app)/pacientes/[id]/page.tsx`

**Interfaces:**
- Consumes: `anotacoesDoPaciente`, `versoesDasAnotacoes`, `AnotacaoProntuario`, `VersaoProntuario` (Task 4); `EditarAnotacaoDialog` (Task 6); `salvarAnotacao` (Task 5); `can` (`@/lib/permissions`); `FormDialog/Field/Textarea/Badge/Card/EstadoVazio`.
- Produces: `SecaoProntuario({ sessao, pacienteId })` — server component composto pela ficha.

- [ ] **Step 1: Criar `src/components/prontuario/nova-anotacao-dialog.tsx`**

```tsx
"use client";

import { salvarAnotacao } from "@/lib/actions/prontuario";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field, Textarea } from "@/components/ui/form";

/** Anotação avulsa do prontuário — sem consulta vinculada (spec §5.2). */
export function NovaAnotacaoDialog({ pacienteId }: { pacienteId: string }) {
  return (
    <FormDialog
      acao={salvarAnotacao}
      rotuloBotao="Nova anotação"
      titulo="Nova anotação clínica"
      descricao="Registro avulso do prontuário, sem consulta vinculada."
      rotuloSubmit="Registrar"
      largura="max-w-xl"
    >
      <input type="hidden" name="pacienteId" value={pacienteId} />

      <Field label="Queixa principal" htmlFor="queixa-avulsa">
        <Textarea id="queixa-avulsa" name="queixa" rows={2} />
      </Field>
      <Field label="Observação" htmlFor="observacao-avulsa">
        <Textarea id="observacao-avulsa" name="observacao" rows={4} />
      </Field>
      <Field label="Conduta" htmlFor="conduta-avulsa">
        <Textarea id="conduta-avulsa" name="conduta" rows={3} />
      </Field>
    </FormDialog>
  );
}
```

- [ ] **Step 2: Criar `src/components/prontuario/anotacao-card.tsx`** (server-safe: só markup + `<details>`)

```tsx
import { EditarAnotacaoDialog } from "@/components/prontuario/editar-anotacao-dialog";
import { Badge } from "@/components/ui/badge";
import type { AnotacaoProntuario, VersaoProntuario } from "@/lib/data/prontuario";
import { dataLonga, horaCurta } from "@/lib/format";

type Props = {
  anotacao: AnotacaoProntuario;
  versoes: VersaoProntuario[];
  podeEditar: boolean;
};

export function AnotacaoCard({ anotacao, versoes, podeEditar }: Props) {
  const editavel =
    podeEditar && anotacao.editavelAte.getTime() > Date.now();

  return (
    <li className="border-b border-divider px-6 py-5 last:border-b-0">
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm font-medium">
          {dataLonga(anotacao.criadoEm)} · {horaCurta(anotacao.criadoEm)}
        </p>
        <Badge tom="neutro">{anotacao.autorNome}</Badge>
        {anotacao.consultaId ? null : <Badge tom="destaque">Avulsa</Badge>}
        {versoes.length > 0 ? (
          <Badge tom="neutro">
            {versoes.length + 1} versão(ões)
          </Badge>
        ) : null}
      </div>

      <dl className="mt-3 grid gap-3 sm:grid-cols-3">
        <div>
          <dt className="text-[12px] tracking-[0.04em] text-muted-foreground uppercase">
            Queixa
          </dt>
          <dd className="mt-0.5 whitespace-pre-line text-sm">
            {anotacao.queixa || "—"}
          </dd>
        </div>
        <div>
          <dt className="text-[12px] tracking-[0.04em] text-muted-foreground uppercase">
            Observação
          </dt>
          <dd className="mt-0.5 whitespace-pre-line text-sm">
            {anotacao.observacao || "—"}
          </dd>
        </div>
        <div>
          <dt className="text-[12px] tracking-[0.04em] text-muted-foreground uppercase">
            Conduta
          </dt>
          <dd className="mt-0.5 whitespace-pre-line text-sm">
            {anotacao.conduta || "—"}
          </dd>
        </div>
      </dl>

      <div className="mt-3 flex items-center gap-3">
        {editavel ? (
          <EditarAnotacaoDialog
            anotacaoId={anotacao.id}
            queixa={anotacao.queixa}
            observacao={anotacao.observacao}
            conduta={anotacao.conduta}
          />
        ) : null}
        {podeEditar && !editavel ? (
          <span className="text-[13px] text-muted-foreground">
            Janela de 24h encerrada — registre uma nova anotação para corrigir.
          </span>
        ) : null}
      </div>

      {versoes.length > 0 ? (
        <details className="mt-3">
          <summary className="cursor-pointer text-[13px] text-muted-foreground">
            Versões anteriores ({versoes.length})
          </summary>
          <ul className="mt-2 flex flex-col gap-3 border-l border-divider pl-4">
            {versoes.map((v) => (
              <li key={v.id} className="text-sm">
                <p className="text-[13px] text-muted-foreground">
                  v{v.versao} · gravada em {dataLonga(v.criadoEm)} às{" "}
                  {horaCurta(v.criadoEm)}
                </p>
                <p className="whitespace-pre-line">
                  <strong>Queixa:</strong> {v.queixa || "—"} ·{" "}
                  <strong>Observação:</strong> {v.observacao || "—"} ·{" "}
                  <strong>Conduta:</strong> {v.conduta || "—"}
                </p>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </li>
  );
}
```

- [ ] **Step 3: Criar `src/components/prontuario/secao-prontuario.tsx`**

```tsx
import { NovaAnotacaoDialog } from "@/components/prontuario/nova-anotacao-dialog";
import { AnotacaoCard } from "@/components/prontuario/anotacao-card";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EstadoVazio } from "@/components/ui/feedback";
import { can } from "@/lib/permissions";
import type { Sessao } from "@/lib/auth/server";
import {
  anotacoesDoPaciente,
  versoesDasAnotacoes,
} from "@/lib/data/prontuario";

export async function SecaoProntuario({
  sessao,
  pacienteId,
}: {
  sessao: Sessao;
  pacienteId: string;
}) {
  const anotacoes = await anotacoesDoPaciente(sessao, pacienteId);
  const versoes = await versoesDasAnotacoes(
    sessao,
    anotacoes.map((a) => a.id),
  );
  const podeAnotar = can(sessao, "prontuario.anotar");

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Prontuário</CardTitle>
          <CardDescription>
            Anotações clínicas com histórico de versões. Editável pelo autor
            por 24 horas.
          </CardDescription>
        </div>
        {podeAnotar ? <NovaAnotacaoDialog pacienteId={pacienteId} /> : null}
      </CardHeader>
      <CardContent className="px-0 pb-0">
        {anotacoes.length === 0 ? (
          <EstadoVazio
            titulo="Nenhuma anotação ainda"
            descricao="As anotações aparecem aqui quando o atendimento é registrado."
          />
        ) : (
          <ul className="flex flex-col">
            {anotacoes.map((anotacao) => (
              <AnotacaoCard
                key={anotacao.id}
                anotacao={anotacao}
                versoes={versoes.filter((v) => v.anotacaoId === anotacao.id)}
                podeEditar={podeAnotar && anotacao.autorId === sessao.id}
              />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 4: Conectar a seção na ficha `src/app/(app)/pacientes/[id]/page.tsx`**

Adicionar aos imports:

```tsx
import { SecaoProntuario } from "@/components/prontuario/secao-prontuario";
import { podeVerProntuarioPaciente } from "@/lib/data/prontuario";
```

Substituir a flag `podeVerHistorico` existente por duas (logo após `const podeVerContato = ...`):

```tsx
const podeVerHistorico = can(sessao, "pacientes.ver_historico");
const podeVerProntuario =
  can(sessao, "prontuario.ver") &&
  (await podeVerProntuarioPaciente(sessao, paciente.id));
```

> Por que o escopo aqui: para `medico`, `prontuario.ver` na matriz é perfil-level; sem a checagem de escopo, o médico veria a seção "Prontuário" vazia na ficha de paciente que ele não atende. Com a checagem, a seção nem aparece.

No JSX, inserir imediatamente **antes** do bloco final de links (`<div className="flex flex-wrap gap-3">`):

```tsx
{podeVerProntuario ? (
  <SecaoProntuario sessao={sessao} pacienteId={paciente.id} />
) : null}
```

- [ ] **Step 5: Verificar**

Run: `npm run typecheck && npm run lint`
Expected: ambos PASS.

**Checkpoint:** ficha mostra a seção Prontuário por perfil e por escopo.

---

### Task 8: Verificação navegada (aceitação da Fase 1)

**Files:** nenhum novo — execução e registro de resultados.

**Interfaces:**
- Consumes: tudo das Tasks 1–7; dev server rodando (`npm run dev`); Playwright MCP.

- [ ] **Step 1: Navegação do médico (Dr. Rafael)**

1. Playwright: login `rafael.moraes@vitaliacare.com.br` / `clinica123`.
2. `/inicio` → clicar **Iniciar atendimento** → `/atendimento/<id>`.
3. Salvar anotação com queixa + conduta → mensagem "Anotação registrada no prontuário." e a tela passa a exibir a anotação salva (leitura) com botão **Editar**.
4. Conferir no banco: `select status from agendamentos where id='<id>'` → `atendido`; `select versao, count(*) from prontuario_anotacoes join prontuario_anotacao_versoes ... group by 1` (ou contar versões = 0 antes da 1ª edição).

- [ ] **Step 2: Edição dentro da janela + auditoria**

1. Em `/atendimento/<id>` ou na ficha → **Editar** → alterar a conduta → salvar.
2. Conferir: mensagem "…versão anterior ficou no histórico"; expandir "Versões anteriores" → v1 com o conteúdo original.

- [ ] **Step 3: Janela expirada (SQL de teste)**

Run:
```bash
node -e "const{Pool}=require('pg');const p=new Pool({connectionString:'postgresql://postgres:postgres@127.0.0.1:5432/vitalia_db'});p.query(\"update prontuario_anotacoes set editavel_ate = now() - interval '1 hour'\").then(r=>{console.log('linhas:',r.rowCount);return p.end()})"
```
Recarregar a ficha: o botão **Editar** desaparece e aparece o aviso de janela encerrada. A tentativa de edição via API (se feita direto) retorna o erro da action.

- [ ] **Step 4: Gestor lê, sem escrever**

Login `marta.lima@vitaliacare.com.br` / `clinica123` → ficha de um paciente da unidade: seção Prontuário visível, **sem** botão "Nova anotação" nem "Editar"; versões expansíveis.

- [ ] **Step 5: Admin lê a rede inteira**

Login `carlos.duarte@vitaliacare.com.br` / `clinica123` → ficha de paciente de outra unidade (via seleção de unidade na lista): seção Prontuário visível, sem botões de escrita.

- [ ] **Step 6: Recepção bloqueada + escopo entre médicos**

1. Login `ana.souza@vitaliacare.com.br` / `clinica123` → ficha do paciente: **sem** seção Prontuário. Acesso direto a `/atendimento/<id>` → `/sem-acesso`.
2. Escopo do médico: dar a outro profissional uma consulta num paciente do Dr. Rafael e conferir que a ficha desse paciente para o **outro** médico não mostra anotações dele (e vice-versa). SQL direto:

```bash
node -e "const{Pool}=require('pg');const p=new Pool({connectionString:'postgresql://postgres:postgres@127.0.0.1:5432/vitalia_db'});p.query(\"select id, nome from profissionais where nome <> 'Dr. Rafael Moraes' limit 1\").then(r=>{console.log('outro profissional:', JSON.stringify(r.rows[0]));return p.end()})"
```

```bash
node -e "const{Pool}=require('pg');const p=new Pool({connectionString:'postgresql://postgres:postgres@127.0.0.1:5432/vitalia_db'});p.query(\"insert into agendamentos (rede_id, unidade_id, paciente_id, profissional_id, inicia_em) select rede_id, unidade_id, id, '<ID_OUTRO_PROFISSIONAL>', now() + interval '2 days' from pacientes where nome = 'Marina Alves Ribeiro' limit 1 returning id\").then(r=>{console.log('nova consulta:', r.rows[0].id);return p.end()})"
```

Depois: login Dr. Rafael → `/pacientes` → Marina continua visível (já tem consulta dele) e a ficha continua com as anotações dele; login do outro médico → a ficha de Marina mostra a seção Prontuário sem anotações de Rafael (escopo de leitura por paciente atendido), e `/atendimento` dessa nova consulta funciona para ele.

- [ ] **Step 7: Fechamento**

Run: `npm run typecheck && npm run lint`
Expected: PASS. Registrar no relatório final os resultados dos Steps 1–6.

**Checkpoint final:** Fase 1 completa — prontuário funcional com auditoria e controle por perfil.

---

## Notas para as Fases seguintes (planos próprios)

- **Fase 2 (ficha clínica):** migration `0006` (`alter table pacientes add column alergias/condicoes_cronicas/medicacoes_continuas text[] default '{}'`), action `salvarFichaClinica`, dialog de edição na seção Prontuário.
- **Fase 3 (anexos):** env `ANEXOS_DIR` (default `./anexos`), `enviarAnexo`/`excluirAnexo` (multipart em server action ou rota `POST /api/prontuario/anexos`), download via rota autenticada que valida escopo antes de ler do disco.
- **Fase 4 (receitas/atestados):** actions `gerarReceita`/`gerarAtestado` escrevem `prontuario_documentos`; página `/prontuario/documentos/[id]` com CSS de impressão.
- A ação `atendimento.iniciar` ficou na matriz sem uso após a Task 6 — remover num cleanup futuro se nada voltar a usá-la.
