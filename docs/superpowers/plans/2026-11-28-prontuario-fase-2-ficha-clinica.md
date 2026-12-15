# Prontuário do Paciente (Fase 2) — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> **Rulings herdadas da Fase 1** (ver `.superpowers/sdd/2026-11-28-prontuario-fase-1/progress.md`): repo **não é Git** — ledger manual por fase (Task 0); sub-skills TDD/verification não existem neste ambiente — gates por task = `npm run typecheck` → `npm run lint` → navegação Playwright/SQL (spec §7); lint tem **2 erros pré-existentes** (`sidebar.tsx:50`, `form-dialog.tsx:56`) que não são deste plano.

**Goal:** Ficha clínica resumida do paciente (alergias, condições crônicas, medicações contínuas) visível na seção Prontuário e na tela de atendimento, editável pelo médico, mais o botão de correção pós-travamento da anotação (spec §2).

**Architecture:** Três colunas `text[]` em `pacientes` (migration 0006) espelhadas em `schema.ts`; leitura pela porta única `src/lib/data/prontuario.ts` (escopo centralizado em `podeVerProntuarioPaciente`, já existente); escrita por server action `salvarFichaClinica` gated por `prontuario.ficha_editar` (já na matriz). A UI reaproveita `Card`/`FormDialog`/`Badge` do design system.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript strict, Drizzle ORM 0.45 (node-postgres), Postgres local, Tailwind 4, UI própria estilo shadcn.

**Spec:** `docs/superpowers/specs/2026-11-28-prontuario-design.md` (ler junto; este plano implementa a **Fase 2** da spec §6 — ficha clínica. A spec §5.2 define a exibição e §5.1 a presença na tela de atendimento).

## Global Constraints

- **Ambiente desta máquina (ver `AGENTS.md`):** `D:` é FAT32 — `dev`/`build` usam `--webpack` (não remova a flag). Env de usuário `DATABASE_URL=file:./dev.db` sabota o `pg`; o `DATABASE_URL` real é `postgresql://postgres:postgres@127.0.0.1:5432/vitalia_db` (mesmo valor em `drizzle.config.json`). Scripts SQL de teste usam essa URL literal.
- **Código e UI em pt-BR** — identificadores (`sessao`, `acao`, `redeId`), rótulos e mensagens.
- **Verificação (sem test runner e sem Git):** cada tarefa termina com `npm run typecheck` → `npm run lint` → verificação de comportamento (navegação Playwright MCP ou SQL). Lint pode ter os 2 erros pré-existentes citados acima; nenhum erro novo em arquivo do plano.
- **`src/lib/permissions.ts` é importado pelo middleware (edge):** não pode depender de banco, `next/headers` nem React. Este plano **não altera permissões** — `prontuario.ficha_editar` já existe (Fase 1, matriz linha 83).
- **Nenhuma consulta sem escopo:** toda query filtra `rede_id` e passa por `podeVerProntuarioPaciente` quando é conteúdo de prontuário.
- **Server actions:** `"use server"`, assinatura `(estado: EstadoAcao, formData: FormData) => Promise<EstadoAcao>`, helpers `ok/erro/campo` de `src/lib/actions/helpers.ts`, `revalidatePath` após mutação.
- **UI:** verde `#0E7C66` (`variant="primary"`) só na ação primária da tela; componentes de `src/components/ui/*` (Card/Badge/FormDialog/Field/Input/EstadoVazio/Aviso). `Button` aceita `variant` primary/secondary/ghost/soft/destructive/link e `size` sm/md/lg/icon.
- **RLS:** o 0005 já aplicado usa escopo **nível-paciente** (ruling do review da Fase 1, assumido como decisão final). As colunas novas herdam as policies de `pacientes` do 0002 — **nenhuma policy nova nesta fase**.
- **`Date.now()` no render viola `react-hooks/purity`** (ruling da Fase 1): qualquer comparação de janela temporal fica em helper fora do componente.
- **Next 16 difere do conhecimento de treino:** em caso de dúvida de API, ler o guia em `node_modules/next/dist/docs/`.

## Interfaces entre tasks (pre-flight)

- Task 1 → 2/3/4/5: colunas `pacientes.alergias/condicoes_cronicas/medicacoes_continuas` (`string[]` no `$inferSelect`) ✓
- Task 2 → 3/4/5: `fichaClinicaDoPaciente(sessao, pacienteId): Promise<FichaClinica | null>` + type `FichaClinica = { alergias: string[]; condicoesCronicas: string[]; medicacoesContinuas: string[] }` ✓
- Task 3 → 4/5: `salvarFichaClinica(estado: EstadoAcao, formData: FormData): Promise<EstadoAcao>` (campos `pacienteId`, `alergias[]`, `condicoesCronicas[]`, `medicacoesContinuas[]`) ✓
- Task 4 → 5: `FichaClinicaCard({ ficha, acaoEditar? })` e `EditarFichaClinicaDialog({ pacienteId, ficha })` reusados na tela de atendimento ✓

## File Structure

```
supabase/migrations/
  0006_ficha_clinica.sql          # ALTER pacientes: 3 colunas text[] (Task 1)
src/db/schema.ts                  # +3 colunas em pacientes (Task 1)
src/lib/data/prontuario.ts        # +FichaClinica, +fichaClinicaDoPaciente; fix formatação linha 215 (Task 2)
src/lib/actions/prontuario.ts     # +salvarFichaClinica, +cap server-side em lerConteudo (Task 3)
src/components/prontuario/
  ficha-clinica-card.tsx          # server-safe: exibe os 3 grupos (Task 4)
  editar-ficha-clinica-dialog.tsx # client: dialog com listas dinâmicas (Task 4)
  secao-prontuario.tsx            # +FichaClinicaCard acima das anotações (Task 4)
  nova-anotacao-dialog.tsx        # +prop consultaId (correção) + maxLength (Task 5)
  form-anotacao.tsx               # +maxLength nos 3 Textareas (Task 5)
  editar-anotacao-dialog.tsx      # +maxLength nos 3 Textareas (Task 5)
src/app/(app)/atendimento/[consultaId]/page.tsx   # +FichaClinicaCard + botão correção (Task 5)
README.md                         # migrations 0004–0006 (Task 6)
AGENTS.md                         # ordem de migrations atualizada (Task 6)
```

Responsibilities: leitura só por `data/prontuario.ts`; escrita só por `actions/prontuario.ts`; componentes recebem dados prontos e não consultam banco (exceto os server components de composição `secao-prontuario.tsx` / página de atendimento).

---

### Task 0: Ledger da fase

**Files:**
- Create: `.superpowers/sdd/2026-11-28-prontuario-fase-2/progress.md`

- [ ] **Step 1: Criar o ledger** (mesmo formato da Fase 1, rulings já declaradas no cabeçalho deste plano):

```markdown
# SDD ledger — plan: docs/superpowers/plans/2026-11-28-prontuario-fase-2-ficha-clinica.md

Ambiente: NÃO é repositório Git — ledger manual (ruling da Fase 1). Gates por task:
npm run typecheck → npm run lint → navegação Playwright/SQL (spec §7).
```

**Checkpoint:** ledger criado; nada de código.

---

### Task 1: Migration 0006 + schema Drizzle

**Files:**
- Create: `supabase/migrations/0006_ficha_clinica.sql`
- Modify: `src/db/schema.ts` (bloco `pacientes`, linhas ~92-109)

**Interfaces:**
- Consumes: nada.
- Produces (Tasks 2-5): colunas `pacientes.alergias`, `pacientes.condicoes_cronicas`, `pacientes.medicacoes_continuas` (`text[] not null default '{}'`) e os campos `string[]` no tipo `Paciente` do Drizzle.

- [ ] **Step 1: Criar `supabase/migrations/0006_ficha_clinica.sql`**

```sql
-- Vitalia Care — Ficha clínica resumida (Fase 2)
-- Listas simples em pacientes. RLS: a tabela pacientes já tem policies no
-- 0002 (row-level por rede/unidade) — colunas novas não precisam de policy.

alter table pacientes
  add column alergias text[] not null default '{}',
  add column condicoes_cronicas text[] not null default '{}',
  add column medicacoes_continuas text[] not null default '{}';
```

- [ ] **Step 2: Espelhar em `src/db/schema.ts`** — dentro de `pacientes`, após `convenio` (antes de `criadoEm`):

```ts
  alergias: text("alergias").array().notNull().default(sql`'{}'::text[]`),
  condicoesCronicas: text("condicoes_cronicas")
    .array()
    .notNull()
    .default(sql`'{}'::text[]`),
  medicacoesContinuas: text("medicacoes_continuas")
    .array()
    .notNull()
    .default(sql`'{}'::text[]`),
```

(`sql` já está importado no topo de `schema.ts`; `text` também.)

- [ ] **Step 3: Aplicar no banco local**

Run: `npx drizzle-kit push --force`
Expected: "Changes applied" — 3 colunas em `vitalia_db.pacientes`.

- [ ] **Step 4: Verificar**

Run: `npm run typecheck`
Expected: PASS (colunas novas ainda não usadas).

Run: `node -e "const{Pool}=require('pg');const p=new Pool({connectionString:'postgresql://postgres:postgres@127.0.0.1:5432/vitalia_db'});p.query(\"select column_name from information_schema.columns where table_name='pacientes' and column_name in ('alergias','condicoes_cronicas','medicacoes_continuas') order by 1\").then(r=>{console.log(r.rows.map(x=>x.column_name).join(', '));return p.end()})"`
Expected: `alergias, condicoes_cronicas, medicacoes_continuas`

**Checkpoint:** colunas no banco; `typecheck` limpo.

---

### Task 2: Data layer — `fichaClinicaDoPaciente`

**Files:**
- Modify: `src/lib/data/prontuario.ts`

**Interfaces:**
- Consumes: `podeVerProntuarioPaciente` (existente), `pacientes` (Task 1), `db`.
- Produces (Tasks 3-5): type `FichaClinica` e `fichaClinicaDoPaciente(sessao: Sessao, pacienteId: string): Promise<FichaClinica | null>` (`null` = fora do escopo ou paciente inexistente).

- [ ] **Step 1: Fix do glitch de formatação (deferred minor da Fase 1)** — a assinatura e o primeiro `if` de `versoesDasAnotacoes` estão na mesma linha. Trocar:

```ts
): Promise<VersaoProntuario[]> {  if (anotacaoIds.length === 0) return [];
```

por:

```ts
): Promise<VersaoProntuario[]> {
  if (anotacaoIds.length === 0) return [];
```

- [ ] **Step 2: Adicionar o type e a query no fim do arquivo**

```ts
export type FichaClinica = {
  alergias: string[];
  condicoesCronicas: string[];
  medicacoesContinuas: string[];
};

/**
 * Ficha clínica resumida (spec §5.2). Null = paciente fora do escopo de
 * prontuário do perfil — a chamada sempre vem de tela já gated por
 * `prontuario.ver`, o re-check é a defesa em profundidade padrão do módulo.
 */
export async function fichaClinicaDoPaciente(
  sessao: Sessao,
  pacienteId: string,
): Promise<FichaClinica | null> {
  if (!(await podeVerProntuarioPaciente(sessao, pacienteId))) return null;
  const [linha] = await db
    .select({
      alergias: pacientes.alergias,
      condicoesCronicas: pacientes.condicoesCronicas,
      medicacoesContinuas: pacientes.medicacoesContinuas,
    })
    .from(pacientes)
    .where(
      and(eq(pacientes.id, pacienteId), eq(pacientes.redeId, sessao.redeId)),
    )
    .limit(1);
  if (!linha) return null;
  return {
    alergias: linha.alergias ?? [],
    condicoesCronicas: linha.condicoesCronicas ?? [],
    medicacoesContinuas: linha.medicacoesContinuas ?? [],
  };
}
```

- [ ] **Step 3: Verificar**

Run: `npm run typecheck`
Expected: PASS.

**Checkpoint:** porta de leitura da ficha clínica pronta, escopo centralizado.

---

### Task 3: Action `salvarFichaClinica`

**Files:**
- Modify: `src/lib/actions/prontuario.ts`

**Interfaces:**
- Consumes: `autorizarAcao`, `campo/erro/ok`, `podeVerProntuarioPaciente`, tabela `pacientes` (Task 1).
- Produces (Tasks 4-5): `salvarFichaClinica(estado: EstadoAcao, formData: FormData): Promise<EstadoAcao>` — campos `pacienteId`, `alergias`, `condicoesCronicas`, `medicacoesContinuas` (repetidos, um `<input>` por item).

- [ ] **Step 1: Adicionar `pacientes` ao import de schema**

```ts
import {
  agendamentos,
  pacientes,
  prontuarioAnotacaoVersoes,
  prontuarioAnotacoes,
} from "@/db/schema";
```

- [ ] **Step 2: Cap server-side no `lerConteudo`** (fecha metade do deferred minor "sem maxLength" — a outra metade é UI, Task 5). Trocar o corpo:

```ts
function lerConteudo(formData: FormData): ConteudoAnotacao | null {
  const queixa = campo(formData, "queixa").slice(0, 2000);
  const observacao = campo(formData, "observacao").slice(0, 5000);
  const conduta = campo(formData, "conduta").slice(0, 5000);
  if (!queixa && !observacao && !conduta) return null;
  return { queixa, observacao, conduta };
}
```

- [ ] **Step 3: Adicionar a action no fim do arquivo**

```ts
const MAX_ITENS_LISTA = 30;
const MAX_CARACTERES_ITEM = 120;

/**
 * Lê uma lista de itens repetidos do form (`formData.getAll`), aparando
 * vazios, espaços, duplicados e tamanho — spec §5.2 (listas simples).
 */
function lerLista(formData: FormData, chave: string): string[] {
  const itens = formData
    .getAll(chave)
    .filter((valor): valor is string => typeof valor === "string")
    .map((valor) => valor.trim().slice(0, MAX_CARACTERES_ITEM))
    .filter((valor) => valor.length > 0);
  return [...new Set(itens)].slice(0, MAX_ITENS_LISTA);
}

/**
 * Salva a ficha clínica (alergias/condições/medicações) — spec §5.2.
 * Escrita só do médico (`prontuario.ficha_editar`) dentro do escopo do
 * paciente; atualização em linha (não é prontuário auditável, é cadastro).
 */
export async function salvarFichaClinica(
  _estado: EstadoAcao,
  formData: FormData,
): Promise<EstadoAcao> {
  const autorizacao = await autorizarAcao("prontuario.ficha_editar");
  if (!autorizacao.ok) return erro(autorizacao.erro);
  const sessao = autorizacao.sessao;

  const pacienteId = campo(formData, "pacienteId");
  if (!pacienteId) return erro("Paciente não identificado.");
  if (!(await podeVerProntuarioPaciente(sessao, pacienteId))) {
    return erro("Este paciente não está no seu escopo.");
  }

  const [resultado] = await db
    .update(pacientes)
    .set({
      alergias: lerLista(formData, "alergias"),
      condicoesCronicas: lerLista(formData, "condicoesCronicas"),
      medicacoesContinuas: lerLista(formData, "medicacoesContinuas"),
    })
    .where(
      and(eq(pacientes.id, pacienteId), eq(pacientes.redeId, sessao.redeId)),
    )
    .returning({ id: pacientes.id });

  if (!resultado) return erro("Paciente não encontrado.");

  revalidatePath(`/pacientes/${pacienteId}`);
  return ok("Ficha clínica atualizada.");
}
```

- [ ] **Step 4: Verificar**

Run: `npm run typecheck`
Expected: PASS (comportamento verificado navegacionalmente na Task 4).

**Checkpoint:** action compilando, gated por `prontuario.ficha_editar` + escopo.

---

### Task 4: Ficha clínica na seção Prontuário

**Files:**
- Create: `src/components/prontuario/ficha-clinica-card.tsx`
- Create: `src/components/prontuario/editar-ficha-clinica-dialog.tsx`
- Modify: `src/components/prontuario/secao-prontuario.tsx` (rewriter inteiro)

**Interfaces:**
- Consumes: `FichaClinica`, `fichaClinicaDoPaciente` (Task 2), `salvarFichaClinica` (Task 3), `can` (`@/lib/permissions`), `FormDialog/Field/Input/Button/Badge/Card/EstadoVazio`.
- Produces (Task 5): `FichaClinicaCard({ ficha: FichaClinica; acaoEditar?: ReactNode })` e `EditarFichaClinicaDialog({ pacienteId: string; ficha: FichaClinica })`.

- [ ] **Step 1: Criar `src/components/prontuario/ficha-clinica-card.tsx`**

```tsx
import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EstadoVazio } from "@/components/ui/feedback";
import type { FichaClinica } from "@/lib/data/prontuario";

type Props = {
  ficha: FichaClinica;
  /** Slot do botão Editar — só entra para quem tem prontuario.ficha_editar. */
  acaoEditar?: ReactNode;
};

/** Ficha clínica resumida — spec §5.2. Server-safe: só exibição. */
export function FichaClinicaCard({ ficha, acaoEditar }: Props) {
  const grupos = [
    { titulo: "Alergias", itens: ficha.alergias, tom: "alerta" as const },
    {
      titulo: "Condições crônicas",
      itens: ficha.condicoesCronicas,
      tom: "neutro" as const,
    },
    {
      titulo: "Medicações contínuas",
      itens: ficha.medicacoesContinuas,
      tom: "info" as const,
    },
  ];
  const vazia = grupos.every((grupo) => grupo.itens.length === 0);

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Ficha clínica</CardTitle>
          <CardDescription>
            Alergias, condições crônicas e medicações de uso contínuo.
          </CardDescription>
        </div>
        {acaoEditar}
      </CardHeader>
      <CardContent>
        {vazia ? (
          <EstadoVazio
            titulo="Ficha clínica ainda sem registros"
            descricao="O médico pode preencher alergias, condições crônicas e medicações pelo botão Editar."
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-3">
            {grupos.map((grupo) => (
              <div key={grupo.titulo}>
                <p className="text-[12px] tracking-[0.04em] text-muted-foreground uppercase">
                  {grupo.titulo}
                </p>
                {grupo.itens.length === 0 ? (
                  <p className="mt-2 text-sm text-muted-foreground">—</p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {grupo.itens.map((item) => (
                      <Badge key={item} tom={grupo.tom}>
                        {item}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
```

(Alergias em tom `alerta` — risco clínico merece o destaque de warning; condições e medicações ficam neutras/info.)

- [ ] **Step 2: Criar `src/components/prontuario/editar-ficha-clinica-dialog.tsx`**

```tsx
"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";

import { salvarFichaClinica } from "@/lib/actions/prontuario";
import { Button } from "@/components/ui/button";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field, Input } from "@/components/ui/form";

const MAX_ITENS = 30;

type Props = {
  pacienteId: string;
  ficha: {
    alergias: string[];
    condicoesCronicas: string[];
    medicacoesContinuas: string[];
  };
};

/**
 * Edição da ficha clínica — spec §5.2 (adicionar/remover itens de lista).
 * O estado mora em `FormFichaClinica`, filho do `FormDialog`: o conteúdo do
 * dialog desmonta ao fechar (Radix), então cada abertura re-inicia as listas
 * com o estado atual do servidor.
 */
export function EditarFichaClinicaDialog({ pacienteId, ficha }: Props) {
  return (
    <FormDialog
      acao={salvarFichaClinica}
      rotuloBotao="Editar"
      titulo="Editar ficha clínica"
      descricao="Listas simples: cada linha é um item. Itens vazios são descartados ao salvar."
      rotuloSubmit="Salvar ficha"
      largura="max-w-xl"
    >
      <FormFichaClinica pacienteId={pacienteId} ficha={ficha} />
    </FormDialog>
  );
}

function FormFichaClinica({ pacienteId, ficha }: Props) {
  const [alergias, setAlergias] = useState<string[]>(ficha.alergias);
  const [condicoes, setCondicoes] = useState<string[]>(ficha.condicoesCronicas);
  const [medicacoes, setMedicacoes] = useState<string[]>(
    ficha.medicacoesContinuas,
  );

  return (
    <>
      <input type="hidden" name="pacienteId" value={pacienteId} />

      <ListaItens
        legenda="Alergias"
        nome="alergias"
        placeholder="Ex.: Dipirona"
        itens={alergias}
        aoMudar={setAlergias}
      />
      <ListaItens
        legenda="Condições crônicas"
        nome="condicoesCronicas"
        placeholder="Ex.: Hipertensão"
        itens={condicoes}
        aoMudar={setCondicoes}
      />
      <ListaItens
        legenda="Medicações contínuas"
        nome="medicacoesContinuas"
        placeholder="Ex.: Losartana 50 mg"
        itens={medicacoes}
        aoMudar={setMedicacoes}
      />
    </>
  );
}

function ListaItens({
  legenda,
  nome,
  placeholder,
  itens,
  aoMudar,
}: {
  legenda: string;
  nome: string;
  placeholder: string;
  itens: string[];
  aoMudar: (itens: string[]) => void;
}) {
  return (
    <Field label={`${legenda} (${itens.length})`}>
      <div className="flex flex-col gap-2">
        {itens.map((item, indice) => (
          <div key={indice} className="flex gap-2">
            <Input
              name={nome}
              value={item}
              maxLength={120}
              placeholder={placeholder}
              onChange={(evento) =>
                aoMudar(
                  itens.map((valor, i) =>
                    i === indice ? evento.target.value : valor,
                  ),
                )
              }
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Remover item de ${legenda}`}
              onClick={() => aoMudar(itens.filter((_, i) => i !== indice))}
            >
              <X />
            </Button>
          </div>
        ))}
        <div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={itens.length >= MAX_ITENS}
            onClick={() => aoMudar([...itens, ""])}
          >
            <Plus />
            Adicionar
          </Button>
        </div>
      </div>
    </Field>
  );
}
```

Os inputs são **controlados** (`value` + `onChange`), não `defaultValue`: com remoção no meio da lista, índices mudam e inputs não controlados deixariam valor desalinhado do estado.

- [ ] **Step 3: Rewriter `src/components/prontuario/secao-prontuario.tsx`** (ficha clínica entra acima das anotações; bloco de anotações permanece idêntico):

```tsx
import { NovaAnotacaoDialog } from "@/components/prontuario/nova-anotacao-dialog";
import { AnotacaoCard } from "@/components/prontuario/anotacao-card";
import { EditarFichaClinicaDialog } from "@/components/prontuario/editar-ficha-clinica-dialog";
import { FichaClinicaCard } from "@/components/prontuario/ficha-clinica-card";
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
  fichaClinicaDoPaciente,
  versoesDasAnotacoes,
} from "@/lib/data/prontuario";

export async function SecaoProntuario({
  sessao,
  pacienteId,
}: {
  sessao: Sessao;
  pacienteId: string;
}) {
  const ficha = await fichaClinicaDoPaciente(sessao, pacienteId);
  const anotacoes = await anotacoesDoPaciente(sessao, pacienteId);
  const versoes = await versoesDasAnotacoes(
    sessao,
    anotacoes.map((a) => a.id),
  );
  const podeAnotar = can(sessao, "prontuario.anotar");
  const podeEditarFicha = can(sessao, "prontuario.ficha_editar");

  return (
    <>
      {ficha ? (
        <FichaClinicaCard
          ficha={ficha}
          acaoEditar={
            podeEditarFicha ? (
              <EditarFichaClinicaDialog pacienteId={pacienteId} ficha={ficha} />
            ) : null
          }
        />
      ) : null}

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
    </>
  );
}
```

- [ ] **Step 4: Verificar**

Run: `npm run typecheck && npm run lint`
Expected: PASS (lint: só os 2 erros pré-existentes).

Navegação (dev server em `http://localhost:3000`; Playwright MCP):
1. Login `rafael.moraes@vitaliacare.com.br` / `clinica123` → ficha de um paciente com consulta dele → card **Ficha clínica** acima de Prontuário, botão **Editar**.
2. Editar → adicionar 1 alergia ("Dipirona"), 1 condição ("Hipertensão"), 1 medicação ("Losartana 50 mg") → **Salvar ficha** → dialog fecha; badges aparecem (alergia em tom alerta).
3. Reabrir o dialog → as listas mostram o estado salvo (confirma o desmonte do conteúdo do Radix; se mostrarem valor antigo, mover o estado para dentro de um componente com `key` incrementada em `estado.ok` e registrar o ruling no ledger).
4. SQL: `node -e "const{Pool}=require('pg');const p=new Pool({connectionString:'postgresql://postgres:postgres@127.0.0.1:5432/vitalia_db'});p.query(\"select alergias, condicoes_cronicas, medicacoes_continuas from pacientes limit 3\").then(r=>{console.log(JSON.stringify(r.rows));return p.end()})"` → arrays preenchidos.
5. Login gestor `marta.lopes@vitaliacare.com.br` / `clinica123` → vê a ficha clínica **sem** botão Editar.
6. Remover todos os itens pelo dialog → salva → EstadoVazio "ainda sem registros".

**Checkpoint:** médico edita a ficha; gestor só lê; estado persiste corretamente.

---

### Task 5: Ficha clínica no atendimento + correção pós-travamento

**Files:**
- Modify: `src/app/(app)/atendimento/[consultaId]/page.tsx`
- Modify: `src/components/prontuario/nova-anotacao-dialog.tsx` (rewriter inteiro — ganha `consultaId` opcional)
- Modify: `src/components/prontuario/form-anotacao.tsx` (+maxLength)
- Modify: `src/components/prontuario/editar-anotacao-dialog.tsx` (+maxLength)

**Interfaces:**
- Consumes: `FichaClinicaCard`, `EditarFichaClinicaDialog` (Task 4), `fichaClinicaDoPaciente` (Task 2), `can` (`@/lib/permissions`), `anotacaoEditavel` (existente).
- Produces: tela de atendimento completa por enquanto até anexos (Fase 3); `NovaAnotacaoDialog({ pacienteId, consultaId?, rotuloBotao? })` também usável na ficha (assinatura compatível — `consultaId` é opcional).

- [ ] **Step 1: Rewriter `src/components/prontuario/nova-anotacao-dialog.tsx`**

```tsx
"use client";

import { salvarAnotacao } from "@/lib/actions/prontuario";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field, Textarea } from "@/components/ui/form";

type Props = {
  pacienteId: string;
  /** Presente = anotação vinculada à consulta (correção pós-travamento — spec §2). */
  consultaId?: string | null;
  rotuloBotao?: string;
};

/** Anotação avulsa (ficha) ou correção vinculada à consulta (atendimento). */
export function NovaAnotacaoDialog({
  pacienteId,
  consultaId = null,
  rotuloBotao = "Nova anotação",
}: Props) {
  const correcao = Boolean(consultaId);
  return (
    <FormDialog
      acao={salvarAnotacao}
      rotuloBotao={rotuloBotao}
      titulo={correcao ? "Nova anotação (correção)" : "Nova anotação clínica"}
      descricao={
        correcao
          ? "Correção registrada como nova anotação vinculada à mesma consulta; a anterior permanece no histórico."
          : "Registro avulso do prontuário, sem consulta vinculada."
      }
      rotuloSubmit="Registrar"
      largura="max-w-xl"
    >
      <input type="hidden" name="pacienteId" value={pacienteId} />
      {consultaId ? (
        <input type="hidden" name="consultaId" value={consultaId} />
      ) : null}

      <Field label="Queixa principal" htmlFor="queixa-avulsa">
        <Textarea
          id="queixa-avulsa"
          name="queixa"
          rows={2}
          maxLength={2000}
        />
      </Field>
      <Field label="Observação" htmlFor="observacao-avulsa">
        <Textarea
          id="observacao-avulsa"
          name="observacao"
          rows={4}
          maxLength={5000}
        />
      </Field>
      <Field label="Conduta" htmlFor="conduta-avulsa">
        <Textarea
          id="conduta-avulsa"
          name="conduta"
          rows={3}
          maxLength={5000}
        />
      </Field>
    </FormDialog>
  );
}
```

- [ ] **Step 2: `maxLength` nos textareas de `form-anotacao.tsx`** (fecha o deferred minor na UI; server já trunca desde a Task 3): adicionar `maxLength={2000}` no Textarea de `queixa`, `maxLength={5000}` em `observacao` e `conduta`.

- [ ] **Step 3: `maxLength` nos textareas de `editar-anotacao-dialog.tsx`** — mesmos valores (2000/5000/5000).

- [ ] **Step 4: Atualizar a tela de atendimento** — quatro mudanças em `src/app/(app)/atendimento/[consultaId]/page.tsx`:

(a) imports novos:

```tsx
import { EditarFichaClinicaDialog } from "@/components/prontuario/editar-ficha-clinica-dialog";
import { FichaClinicaCard } from "@/components/prontuario/ficha-clinica-card";
import { NovaAnotacaoDialog } from "@/components/prontuario/nova-anotacao-dialog";
import { fichaClinicaDoPaciente } from "@/lib/data/prontuario";
import { can } from "@/lib/permissions";
```

(b) depois de `const anotacao = await anotacaoDaConsulta(...)`, buscar a ficha e a permissão:

```tsx
  const ficha = await fichaClinicaDoPaciente(sessao, consulta.pacienteId);
  const podeEditarFicha = can(sessao, "prontuario.ficha_editar");
```

(c) no card da anotação existente, o slot de edição passa a ter o fallback de correção (spec §2: "Após travar, correção = nova anotação vinculada à mesma consulta" — fecha o deferred minor "falta UI de correção" apontado para a Fase 2 no ledger da Fase 1). Trocar o bloco `{podeEditarAnotacao ? (...) : null}` por:

```tsx
              {podeEditarAnotacao ? (
                <div>
                  <EditarAnotacaoDialog
                    anotacaoId={anotacao.id}
                    queixa={anotacao.queixa}
                    observacao={anotacao.observacao}
                    conduta={anotacao.conduta}
                  />
                </div>
              ) : (
                <div>
                  <NovaAnotacaoDialog
                    pacienteId={consulta.pacienteId}
                    consultaId={consulta.id}
                    rotuloBotao="Nova anotação (correção)"
                  />
                </div>
              )}
```

(A chamada `salvarAnotacao` já aceita segunda anotação da mesma consulta — sem constraint unique; o flip de status é no-op porque `atendido` não está em `["agendado","confirmado"]`.)

(d) após o Card da anotação (antes do fechamento do fragmento), inserir a ficha clínica em leitura:

```tsx
      {ficha ? (
        <FichaClinicaCard
          ficha={ficha}
          acaoEditar={
            podeEditarFicha ? (
              <EditarFichaClinicaDialog
                pacienteId={consulta.pacienteId}
                ficha={ficha}
              />
            ) : null
          }
        />
      ) : null}
```

- [ ] **Step 5: Verificar**

Run: `npm run typecheck && npm run lint`
Expected: PASS (lint: só os 2 pré-existentes).

Navegação:
1. Médico → `/atendimento/<id>` de consulta agendada → ficha clínica aparece abaixo da anotação, com **Editar**.
2. Salvar anotação → consulta vira `atendido`; Editar disponível (janela aberta).
3. **Correção:** forçar travamento via SQL `update prontuario_anotacoes set editavel_ate = now() - interval '1 hour' where consulta_id = '<id>'` → recarregar a tela → **Editar some** e **"Nova anotação (correção)"** aparece → abrir, escrever correção, Registrar → nova linha em `prontuario_anotacoes` com o mesmo `consulta_id` (SQL: `select id, criado_em from prontuario_anotacoes where consulta_id = '<id>' order by criado_em` → 2 linhas) e a tela passa a mostrar a mais recente.
4. Ficha clínica editável direto na tela de atendimento → salva e reflita na ficha do paciente (revalidate).
5. Gestor (`marta.lopes@…`) → tela de atendimento bloqueada (middleware) — sem mudança.

**Checkpoint:** atendimento mostra ficha clínica; travamento tem caminho de correção.

---

### Task 6: Documentação (deferred minor da Fase 1)

**Files:**
- Modify: `README.md` (~linhas 95-98)
- Modify: `AGENTS.md` (seção Banco de dados)

- [ ] **Step 1: README** — trocar o bloco:

```markdown
supabase/migrations/
├── 0001_schema.sql                    # tabelas mínimas
├── 0002_rls.sql                       # policies RLS por rede e unidade
└── 0003_seed.sql                      # dados de exemplo
```

por:

```markdown
supabase/migrations/
├── 0001_schema.sql                    # tabelas mínimas
├── 0002_rls.sql                       # policies RLS por rede e unidade
├── 0003_seed.sql                      # dados de exemplo
├── 0004_prontuario.sql                # tabelas do prontuário (anotações, versões, documentos, anexos)
├── 0005_prontuario_rls.sql            # RLS do prontuário (só roda no Supabase)
└── 0006_ficha_clinica.sql             # colunas da ficha clínica em pacientes
```

- [ ] **Step 2: AGENTS.md** — trocar `Ordem das migrations do Supabase: 0001_schema → 0002_rls → 0003_seed.` por:

```markdown
Ordem das migrations do Supabase: 0001_schema → 0002_rls → 0003_seed → 0004_prontuario → 0005_prontuario_rls (só Supabase) → 0006_ficha_clinica.
```

e a frase "src/db/schema.ts deve espelhar supabase/migrations/0001_schema.sql (enums com os mesmos nomes SQL)" por:

```markdown
- `src/db/schema.ts` deve espelhar o SQL de `supabase/migrations/` (0001_schema + 0004_prontuario + 0006_ficha_clinica; enums com os mesmos nomes SQL).
```

- [ ] **Step 3: Verificar**

Run: `grep -n "0004\|0005\|0006" README.md AGENTS.md`
Expected: as novas linhas presentes.

**Checkpoint:** docs alinhadas ao estado real das migrations.

---

### Task 7: Verificação final da fase (spec §7 estendido)

- [ ] **Step 1: Suite navegacional completa** (dev server no ar):

1. Médico (Rafael): ficha do paciente → editar ficha clínica → salvar → reabrir dialog (estado do servidor) → SQL confere arrays.
2. Médico: atendimento → ficha clínica visível → Editar funciona → salvar anotação → consulta `atendido` (regressão da Fase 1).
3. Correção: `editavel_ate` no passado → Editar some → "Nova anotação (correção)" cria 2ª anotação da mesma consulta (SQL).
4. Gestor (Marta): ficha → vê ficha clínica sem Editar; anotações sem botões de escrita (regressão).
5. Admin (Carlos): vê ficha clínica de paciente de outra unidade (escopo rede).
6. Recepção (Ana): sem seção Prontuário na ficha (regressão).
7. Escopo: Rafael em paciente sem consulta dele → sem seção Prontuário (regressão).

- [ ] **Step 2: Gates finais**

Run: `npm run typecheck && npm run lint`
Expected: PASS / só os 2 erros pré-existentes.

- [ ] **Step 3: Registrar no ledger** — uma linha `Task N: complete (tests: … → …)` por task + rulings tomadas.

**Checkpoint:** Fase 2 completa — ficha clínica entrega spec §3.2, §5.1 e §5.2.
