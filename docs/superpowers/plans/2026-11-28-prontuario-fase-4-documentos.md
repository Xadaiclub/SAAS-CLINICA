# Prontuário do Paciente (Fase 4) — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> **Rulings herdadas da Fase 1** (ver `.superpowers/sdd/2026-11-28-prontuario-fase-1/progress.md`): repo **não é Git** — ledger manual por fase; sub-skills TDD/verification não existem — gates por task = `npm run typecheck` → `npm run lint` → navegação Playwright/SQL (spec §7); lint tem **2 erros pré-existentes** (`sidebar.tsx:50`, `form-dialog.tsx:56`).

**Goal:** Receitas e atestados gerados no app por form estruturado, persistidos em `prontuario_documentos` (jsonb), listados na ficha e no atendimento, e visualizados numa página imprimível (`/prontuario/documentos/[id]`) com CSS `@media print` — spec §2, §5.3, §5.4. Sem assinatura digital nesta fase; documento é **append-only** (sem editar/excluir).

**Architecture:** Tabela `prontuario_documentos` e enum `tipo_documento` já existem (Fase 1) com RLS 0005 aplicado — esta fase é application layer: data layer com validadores do `conteudo` jsonb, duas server actions (`gerarReceita`, `gerarAtestado`), dois dialogs (receita com linhas dinâmicas), listagens e a página imprimível. A página de documento nasce em `src/app/prontuario/…`, **fora** do grupo `(app)` — sem sidebar/header (o root layout só tem html/body + Toaster), o que resolve a impressão sem esconder chrome.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript strict, Drizzle 0.45, Tailwind 4, UI própria.

**Spec:** `docs/superpowers/specs/2026-11-28-prontuario-design.md` (ler junto; **Fase 4** da spec §6, §5.3 define a página imprimível, §3.1 os shapes do jsonb: receita `{ itens: [{ medicamento, posologia, instrucoes }] }`, atestado `{ inicio, dias, cid }`).

## Global Constraints

- **Ambiente desta máquina (ver `AGENTS.md`):** `D:` é FAT32 — `dev`/`build` usam `--webpack` (não remova). `DATABASE_URL` real: `postgresql://postgres:postgres@127.0.0.1:5432/vitalia_db`. Disco instável: dev server caindo com I/O error → reiniciar, não é regressão.
- **Código e UI em pt-BR.**
- **Verificação:** cada task termina com `npm run typecheck` → `npm run lint` → verificação de comportamento. Lint: só os 2 erros pré-existentes são tolerados.
- **Nenhuma consulta sem escopo:** `rede_id` sempre; documento só por `podeVerProntuarioPaciente`.
- **Server actions:** padrão do repo (`autorizarAcao` → validação → escopo → `revalidatePath`).
- **UI:** `primary` (verde) só uma por tela — na página do documento, é **Imprimir**; nas listagens, os botões de gerar são FormDialog (secondary).
- **Datas pt-BR:** strings `YYYY-MM-DD` viram `Date` com o truque `T12:00:00Z` (padrão do repo em `pacientes/[id]/page.tsx:126`) — `new Date("2026-11-28")` solto desfaz um dia no fuso `-03:00`.
- **RLS:** nenhuma policy nova — `prontuario_documentos` já tem leitura/inserção no 0005; sem update/delete (append-only).
- **Rotas:** `/prontuario` já está em `ROTAS_PROTEGIDAS` (`prontuario.ver`) e o middleware cobre a página imprimível — mas rotas **de API** não passam; esta fase não cria API nova.
- **Next 16 difere do conhecimento de treino:** dúvida de API → `node_modules/next/dist/docs/`.

## Interfaces entre tasks (pre-flight)

- Task 1 → 2/4/5: types `DocumentoProntuario`, `ConteudoReceita`, `ConteudoAtestado`; `documentosDoPaciente(sessao, pacienteId)`, `documentoParaImpressao(sessao, documentoId)`, `lerConteudoReceita(conteudo: unknown)`, `lerConteudoAtestado(conteudo: unknown)` ✓
- Task 2 → 3/5: `gerarReceita(estado, formData)` / `gerarAtestado(estado, formData)` (campos `pacienteId`, `consultaId?`, itens/`inicio`/`dias`/`cid`) ✓
- Task 3 → 5: `GerarReceitaDialog({ pacienteId, consultaId?, rotuloBotao? })`, `GerarAtestadoDialog({ pacienteId, consultaId?, rotuloBotao? })` ✓
- Task 4 → 5: rota `/prontuario/documentos/[id]` referenciada pelos links "Abrir" ✓

## File Structure

```
src/lib/data/prontuario.ts              # +tipos/validadores do jsonb, +documentosDoPaciente, +documentoParaImpressao (Task 1)
src/lib/actions/prontuario.ts           # +gerarReceita, +gerarAtestado, +resolverDestinoDocumento (Task 2)
src/components/prontuario/
  gerar-receita-dialog.tsx              # client: itens dinâmicos (Task 3)
  gerar-atestado-dialog.tsx             # client: início/dias/CID (Task 3)
  botao-imprimir.tsx                    # client: window.print() (Task 4)
  secao-documentos.tsx                  # server: card de listagem (Task 5)
  secao-prontuario.tsx                  # +SecaoDocumentos na ficha (Task 5)
src/app/prontuario/documentos/[id]/page.tsx   # página imprimível, FORA do (app) (Task 4)
src/app/globals.css                     # +@media print (Task 4)
src/app/(app)/atendimento/[consultaId]/page.tsx   # +receitas/atestados do atendimento (Task 5)
```

Responsibilities: `data/prontuario.ts` lê e valida o jsonb (os validadores são a única interpretação do `conteudo` — a página e as listagens nunca fazem cast solto); `actions/prontuario.ts` valida e grava; a página imprimível só compõe.

---

### Task 0: Ledger da fase

**Files:**
- Create: `.superpowers/sdd/2026-11-28-prontuario-fase-4/progress.md`

- [ ] **Step 1: Criar o ledger:**

```markdown
# SDD ledger — plan: docs/superpowers/plans/2026-11-28-prontuario-fase-4-documentos.md

Ambiente: NÃO é repositório Git — ledger manual (ruling da Fase 1). Gates por task:
npm run typecheck → npm run lint → navegação Playwright/SQL (spec §7).
```

**Checkpoint:** ledger criado.

---

### Task 1: Data layer — documentos e validadores do jsonb

**Files:**
- Modify: `src/lib/data/prontuario.ts` (append)

**Interfaces:**
- Consumes: `prontuarioDocumentos`, `pacientes`, `unidades`, `redes`, `usuariosPerfis`, `podeVerProntuarioPaciente`.
- Produces (Tasks 2/4/5):
  - `type DocumentoProntuario = { id; tipo: "receita" | "atestado"; conteudo: unknown; pacienteId; consultaId: string | null; autorId; autorNome; criadoEm: Date }`
  - `type ConteudoReceita = { itens: { medicamento: string; posologia: string; instrucoes: string }[] }`
  - `type ConteudoAtestado = { inicio: string; dias: number; cid: string | null }`
  - `documentosDoPaciente(sessao, pacienteId): Promise<DocumentoProntuario[]>`
  - `documentoParaImpressao(sessao, documentoId): Promise<DocumentoParaImpressao | null>`
  - `lerConteudoReceita(conteudo: unknown): ConteudoReceita | null` / `lerConteudoAtestado(conteudo: unknown): ConteudoAtestado | null`

- [ ] **Step 1: Adicionar ao fim de `src/lib/data/prontuario.ts`**

```ts
export type DocumentoProntuario = {
  id: string;
  tipo: "receita" | "atestado";
  conteudo: unknown;
  pacienteId: string;
  consultaId: string | null;
  autorId: string;
  autorNome: string;
  criadoEm: Date;
};

/** Shapes do jsonb — spec §3.1. Os validadores são a única interpretação. */
export type ConteudoReceita = {
  itens: { medicamento: string; posologia: string; instrucoes: string }[];
};

export type ConteudoAtestado = {
  inicio: string; // YYYY-MM-DD
  dias: number;
  cid: string | null;
};

export function lerConteudoReceita(conteudo: unknown): ConteudoReceita | null {
  if (typeof conteudo !== "object" || conteudo === null) return null;
  const itens = (conteudo as { itens?: unknown }).itens;
  if (!Array.isArray(itens) || itens.length === 0) return null;
  const validos: ConteudoReceita["itens"] = [];
  for (const item of itens) {
    if (typeof item !== "object" || item === null) return null;
    const { medicamento, posologia, instrucoes } = item as Record<
      string,
      unknown
    >;
    if (typeof medicamento !== "string" || medicamento.length === 0) return null;
    validos.push({
      medicamento,
      posologia: typeof posologia === "string" ? posologia : "",
      instrucoes: typeof instrucoes === "string" ? instrucoes : "",
    });
  }
  return { itens: validos };
}

export function lerConteudoAtestado(conteudo: unknown): ConteudoAtestado | null {
  if (typeof conteudo !== "object" || conteudo === null) return null;
  const { inicio, dias, cid } = conteudo as Record<string, unknown>;
  if (typeof inicio !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(inicio)) {
    return null;
  }
  if (typeof dias !== "number" || !Number.isInteger(dias) || dias < 1 || dias > 90) {
    return null;
  }
  return {
    inicio,
    dias,
    cid: typeof cid === "string" && cid.length > 0 ? cid : null,
  };
}

export async function documentosDoPaciente(
  sessao: Sessao,
  pacienteId: string,
): Promise<DocumentoProntuario[]> {
  if (!(await podeVerProntuarioPaciente(sessao, pacienteId))) return [];
  return db
    .select({
      id: prontuarioDocumentos.id,
      tipo: prontuarioDocumentos.tipo,
      conteudo: prontuarioDocumentos.conteudo,
      pacienteId: prontuarioDocumentos.pacienteId,
      consultaId: prontuarioDocumentos.consultaId,
      autorId: prontuarioDocumentos.autorId,
      autorNome: usuariosPerfis.nome,
      criadoEm: prontuarioDocumentos.criadoEm,
    })
    .from(prontuarioDocumentos)
    .innerJoin(
      usuariosPerfis,
      eq(usuariosPerfis.id, prontuarioDocumentos.autorId),
    )
    .where(
      and(
        eq(prontuarioDocumentos.pacienteId, pacienteId),
        eq(prontuarioDocumentos.redeId, sessao.redeId),
      ),
    )
    .orderBy(desc(prontuarioDocumentos.criadoEm));
}

export type DocumentoParaImpressao = DocumentoProntuario & {
  pacienteNome: string;
  pacienteNascimento: string | null;
  unidadeNome: string;
  unidadeEndereco: string;
  redeNome: string;
};

/** Documento completo para a página imprimível — escopo resolvido (spec §5.3). */
export async function documentoParaImpressao(
  sessao: Sessao,
  documentoId: string,
): Promise<DocumentoParaImpressao | null> {
  const [linha] = await db
    .select({
      id: prontuarioDocumentos.id,
      tipo: prontuarioDocumentos.tipo,
      conteudo: prontuarioDocumentos.conteudo,
      pacienteId: prontuarioDocumentos.pacienteId,
      consultaId: prontuarioDocumentos.consultaId,
      autorId: prontuarioDocumentos.autorId,
      autorNome: usuariosPerfis.nome,
      criadoEm: prontuarioDocumentos.criadoEm,
      pacienteNome: pacientes.nome,
      pacienteNascimento: pacientes.dataNascimento,
      unidadeNome: unidades.nome,
      unidadeEndereco: unidades.endereco,
      redeNome: redes.nome,
    })
    .from(prontuarioDocumentos)
    .innerJoin(
      usuariosPerfis,
      eq(usuariosPerfis.id, prontuarioDocumentos.autorId),
    )
    .innerJoin(pacientes, eq(pacientes.id, prontuarioDocumentos.pacienteId))
    .innerJoin(unidades, eq(unidades.id, prontuarioDocumentos.unidadeId))
    .innerJoin(redes, eq(redes.id, prontuarioDocumentos.redeId))
    .where(
      and(
        eq(prontuarioDocumentos.id, documentoId),
        eq(prontuarioDocumentos.redeId, sessao.redeId),
      ),
    )
    .limit(1);
  if (!linha) return null;
  if (!(await podeVerProntuarioPaciente(sessao, linha.pacienteId))) return null;
  return linha;
}
```

- [ ] **Step 2: Imports** — garantir no topo do arquivo que o import de `@/db/schema` inclui `prontuarioDocumentos` e `redes` (novos neste bloco; `and/desc/eq` já estão importados).

- [ ] **Step 3: Verificar**

Run: `npm run typecheck`
Expected: PASS.

**Checkpoint:** leitura de documentos com escopo e validadores do jsonb.

---

### Task 2: Actions `gerarReceita` e `gerarAtestado`

**Files:**
- Modify: `src/lib/actions/prontuario.ts`

**Interfaces:**
- Consumes: `autorizarAcao("prontuario.documentar")` (já na matriz), `campo/opcional` (`helpers.ts`), `podeVerProntuarioPaciente`, tabelas `agendamentos`/`pacientes`/`prontuarioDocumentos`.
- Produces (Task 3/5): `gerarReceita(estado: EstadoAcao, formData: FormData)` — campos `pacienteId`, `consultaId?`, `medicamento[]`, `posologia[]`, `instrucoes[]`; `gerarAtestado(estado: EstadoAcao, formData: FormData)` — campos `pacienteId`, `consultaId?`, `inicio`, `dias`, `cid?`.

- [ ] **Step 1: Imports** — adicionar `prontuarioDocumentos` ao import de schema e `opcional` aos helpers:

```ts
import {
  agendamentos,
  pacientes,
  prontuarioAnexos,
  prontuarioAnotacaoVersoes,
  prontuarioAnotacoes,
  prontuarioDocumentos,
} from "@/db/schema";
import { campo, erro, ok, opcional } from "@/lib/actions/helpers";
```

(`prontuarioAnexos` só entra se a Fase 3 já tiver sido aplicada — manter o estado real do arquivo.)

- [ ] **Step 2: Adicionar no fim do arquivo**

```ts
/**
 * Destino do documento (unidade do registro): consulta do próprio médico →
 * unidade da consulta (bloqueando cancelado/faltou, igual à anotação — spec
 * §5.1); avulso → unidade do paciente (ruling da Fase 3, nunca nula).
 */
async function resolverDestinoDocumento(
  sessao: Sessao,
  pacienteId: string,
  consultaId: string | null,
): Promise<{ unidadeId: string } | { erro: string }> {
  if (consultaId) {
    if (!sessao.profissionalId) {
      return { erro: "Perfil sem profissional vinculado." };
    }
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
    if (!consulta) return { erro: "Esta consulta não está na sua agenda." };
    if (consulta.status === "cancelado" || consulta.status === "faltou") {
      return {
        erro: "Esta consulta foi cancelada e não pode receber documentos.",
      };
    }
    if (consulta.pacienteId !== pacienteId) {
      return { erro: "Este paciente não pertence à consulta informada." };
    }
    return { unidadeId: consulta.unidadeId };
  }

  const [paciente] = await db
    .select({ id: pacientes.id, unidadeId: pacientes.unidadeId })
    .from(pacientes)
    .where(
      and(eq(pacientes.id, pacienteId), eq(pacientes.redeId, sessao.redeId)),
    )
    .limit(1);
  if (!paciente) return { erro: "Paciente não encontrado." };
  return { unidadeId: paciente.unidadeId };
}

const MAX_ITENS_RECEITA = 10;

function lerItensReceita(formData: FormData) {
  const medicamentos = formData
    .getAll("medicamento")
    .filter((valor): valor is string => typeof valor === "string");
  const posologias = formData
    .getAll("posologia")
    .filter((valor): valor is string => typeof valor === "string");
  const instrucoes = formData
    .getAll("instrucoes")
    .filter((valor): valor is string => typeof valor === "string");

  const itens: {
    medicamento: string;
    posologia: string;
    instrucoes: string;
  }[] = [];
  for (let i = 0; i < medicamentos.length; i++) {
    const medicamento = medicamentos[i].trim().slice(0, 200);
    if (!medicamento) continue;
    itens.push({
      medicamento,
      posologia: (posologias[i] ?? "").trim().slice(0, 300),
      instrucoes: (instrucoes[i] ?? "").trim().slice(0, 300),
    });
  }
  if (itens.length === 0) return null;
  return itens.slice(0, MAX_ITENS_RECEITA);
}

/** Receita estruturada → jsonb (spec §3.1). Documento permanente. */
export async function gerarReceita(
  _estado: EstadoAcao,
  formData: FormData,
): Promise<EstadoAcao> {
  const autorizacao = await autorizarAcao("prontuario.documentar");
  if (!autorizacao.ok) return erro(autorizacao.erro);
  const sessao = autorizacao.sessao;

  const pacienteId = campo(formData, "pacienteId");
  const consultaId = campo(formData, "consultaId") || null;
  const itens = lerItensReceita(formData);

  if (!pacienteId) return erro("Paciente não identificado.");
  if (!itens) return erro("Escreva ao menos um medicamento.");
  if (!(await podeVerProntuarioPaciente(sessao, pacienteId))) {
    return erro("Este paciente não está no seu escopo.");
  }

  const destino = await resolverDestinoDocumento(sessao, pacienteId, consultaId);
  if ("erro" in destino) return erro(destino.erro);

  await db.insert(prontuarioDocumentos).values({
    redeId: sessao.redeId,
    unidadeId: destino.unidadeId,
    pacienteId,
    consultaId,
    autorId: sessao.id,
    tipo: "receita",
    conteudo: { itens },
  });

  revalidar(pacienteId, consultaId);
  return ok("Receita registrada no prontuário.");
}

function lerAtestado(formData: FormData) {
  const inicio = campo(formData, "inicio");
  const dias = Number(campo(formData, "dias"));
  const cid = opcional(formData, "cid")?.slice(0, 100) ?? null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(inicio)) return null;
  if (!Number.isInteger(dias) || dias < 1 || dias > 90) return null;
  return { inicio, dias, cid };
}

/** Atestado estruturado → jsonb (spec §3.1). Documento permanente. */
export async function gerarAtestado(
  _estado: EstadoAcao,
  formData: FormData,
): Promise<EstadoAcao> {
  const autorizacao = await autorizarAcao("prontuario.documentar");
  if (!autorizacao.ok) return erro(autorizacao.erro);
  const sessao = autorizacao.sessao;

  const pacienteId = campo(formData, "pacienteId");
  const consultaId = campo(formData, "consultaId") || null;
  const conteudo = lerAtestado(formData);

  if (!pacienteId) return erro("Paciente não identificado.");
  if (!conteudo) {
    return erro("Informe a data de início e uma quantidade de dias entre 1 e 90.");
  }
  if (!(await podeVerProntuarioPaciente(sessao, pacienteId))) {
    return erro("Este paciente não está no seu escopo.");
  }

  const destino = await resolverDestinoDocumento(sessao, pacienteId, consultaId);
  if ("erro" in destino) return erro(destino.erro);

  await db.insert(prontuarioDocumentos).values({
    redeId: sessao.redeId,
    unidadeId: destino.unidadeId,
    pacienteId,
    consultaId,
    autorId: sessao.id,
    tipo: "atestado",
    conteudo,
  });

  revalidar(pacienteId, consultaId);
  return ok("Atestado registrado no prontuário.");
}
```

- [ ] **Step 3: Verificar**

Run: `npm run typecheck`
Expected: PASS.

**Checkpoint:** geração de documentos gated por `prontuario.documentar` + escopo, com destino de unidade resolvido (ruling compartilhada com a Fase 3).

---

### Task 3: Dialogs de receita e atestado

**Files:**
- Create: `src/components/prontuario/gerar-receita-dialog.tsx`
- Create: `src/components/prontuario/gerar-atestado-dialog.tsx`

**Interfaces:**
- Consumes: `gerarReceita`/`gerarAtestado` (Task 2), `FormDialog/Field/Input/Textarea/Button`, `dataIsoParaInput` (`@/lib/format`).
- Produces (Task 5): `GerarReceitaDialog({ pacienteId, consultaId?, rotuloBotao? })`, `GerarAtestadoDialog({ pacienteId, consultaId?, rotuloBotao? })`.

- [ ] **Step 1: Criar `src/components/prontuario/gerar-receita-dialog.tsx`**

```tsx
"use client";

import { useRef, useState } from "react";
import { Plus, X } from "lucide-react";

import { gerarReceita } from "@/lib/actions/prontuario";
import { Button } from "@/components/ui/button";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field, Input, Textarea } from "@/components/ui/form";

type Props = {
  pacienteId: string;
  consultaId?: string | null;
  rotuloBotao?: string;
};

const MAX_ITENS = 10;

export function GerarReceitaDialog({
  pacienteId,
  consultaId = null,
  rotuloBotao = "Gerar receita",
}: Props) {
  return (
    <FormDialog
      acao={gerarReceita}
      rotuloBotao={rotuloBotao}
      titulo="Nova receita"
      descricao="Itens estruturados de medicamento e posologia. O documento é permanente — não pode ser editado nem excluído."
      rotuloSubmit="Gerar receita"
      largura="max-w-xl"
    >
      <FormReceita pacienteId={pacienteId} consultaId={consultaId} />
    </FormDialog>
  );
}

/** Estado mora no filho do dialog: cada abertura re-inicia as linhas (Radix desmonta o conteúdo). */
function FormReceita({
  pacienteId,
  consultaId,
}: {
  pacienteId: string;
  consultaId: string | null;
}) {
  const [linhas, setLinhas] = useState<{ id: number }[]>([{ id: 0 }]);
  const proximoId = useRef(1);

  return (
    <>
      <input type="hidden" name="pacienteId" value={pacienteId} />
      {consultaId ? (
        <input type="hidden" name="consultaId" value={consultaId} />
      ) : null}

      {linhas.map((linha, indice) => (
        <div
          key={linha.id}
          className="flex flex-col gap-2 rounded-card border border-divider p-3"
        >
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">Item {indice + 1}</p>
            {linhas.length > 1 ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Remover item ${indice + 1}`}
                onClick={() =>
                  setLinhas(linhas.filter((l) => l.id !== linha.id))
                }
              >
                <X />
              </Button>
            ) : null}
          </div>

          <Field label="Medicamento" htmlFor={`medicamento-${linha.id}`}>
            <Input
              id={`medicamento-${linha.id}`}
              name="medicamento"
              maxLength={200}
              placeholder="Ex.: Meloxicam 15 mg — comprimidos"
            />
          </Field>
          <Field label="Posologia" htmlFor={`posologia-${linha.id}`}>
            <Textarea
              id={`posologia-${linha.id}`}
              name="posologia"
              rows={2}
              maxLength={300}
              placeholder="Ex.: 1 comprimido a cada 24 horas, por 5 dias, após o café."
            />
          </Field>
          <Field label="Instruções (opcional)" htmlFor={`instrucoes-${linha.id}`}>
            <Input
              id={`instrucoes-${linha.id}`}
              name="instrucoes"
              maxLength={300}
              placeholder="Ex.: ingerir com bastante água"
            />
          </Field>
        </div>
      ))}

      <div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={linhas.length >= MAX_ITENS}
          onClick={() => {
            setLinhas([...linhas, { id: proximoId.current }]);
            proximoId.current += 1;
          }}
        >
          <Plus />
          Adicionar item
        </Button>
      </div>
    </>
  );
}
```

- [ ] **Step 2: Criar `src/components/prontuario/gerar-atestado-dialog.tsx`**

```tsx
"use client";

import { gerarAtestado } from "@/lib/actions/prontuario";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field, Input } from "@/components/ui/form";
import { dataIsoParaInput } from "@/lib/format";

type Props = {
  pacienteId: string;
  consultaId?: string | null;
  rotuloBotao?: string;
};

export function GerarAtestadoDialog({
  pacienteId,
  consultaId = null,
  rotuloBotao = "Gerar atestado",
}: Props) {
  return (
    <FormDialog
      acao={gerarAtestado}
      rotuloBotao={rotuloBotao}
      titulo="Novo atestado médico"
      descricao="Período de afastamento em dias. O documento é permanente — não pode ser editado nem excluído."
      rotuloSubmit="Gerar atestado"
    >
      <input type="hidden" name="pacienteId" value={pacienteId} />
      {consultaId ? (
        <input type="hidden" name="consultaId" value={consultaId} />
      ) : null}

      <Field label="Início do afastamento" htmlFor="inicio">
        <Input
          id="inicio"
          name="inicio"
          type="date"
          defaultValue={dataIsoParaInput()}
          required
        />
      </Field>
      <Field label="Dias" htmlFor="dias" ajuda="Entre 1 e 90 dias.">
        <Input
          id="dias"
          name="dias"
          type="number"
          min={1}
          max={90}
          defaultValue={1}
          required
        />
      </Field>
      <Field label="CID (opcional)" htmlFor="cid">
        <Input id="cid" name="cid" maxLength={100} placeholder="Ex.: M54.5" />
      </Field>
    </FormDialog>
  );
}
```

- [ ] **Step 3: Verificar**

Run: `npm run typecheck && npm run lint`
Expected: PASS.

**Checkpoint:** forms estruturados prontos; comportamento verificado na Task 5.

---

### Task 4: Página imprimível `/prontuario/documentos/[id]`

**Files:**
- Create: `src/app/prontuario/documentos/[id]/page.tsx` (**fora** do grupo `(app)`)
- Create: `src/components/prontuario/botao-imprimir.tsx`
- Modify: `src/app/globals.css` (append)

**Interfaces:**
- Consumes: `exigirPermissao("prontuario.ver")`, `documentoParaImpressao` + validadores (Task 1), `dataLonga/dataCurta/horaCurta/idade/somarDias` (`@/lib/format`), `Button`, `Link`.
- Produces: rota acessível por "Abrir" nas listagens (Task 5). O middleware já protege o prefixo `/prontuario` (`prontuario.ver`); a página re-checa com `exigirPermissao`.

- [ ] **Step 1: Criar `src/components/prontuario/botao-imprimir.tsx`**

```tsx
"use client";

import { Printer } from "lucide-react";

import { Button } from "@/components/ui/button";

/** Única ação primary da página do documento — spec §5.3. */
export function BotaoImprimir() {
  return (
    <Button
      variant="primary"
      size="md"
      onClick={() => window.print()}
    >
      <Printer />
      Imprimir
    </Button>
  );
}
```

- [ ] **Step 2: Criar `src/app/prontuario/documentos/[id]/page.tsx`**

Fora do `(app)`: herda só o root layout (html/body + Toaster) — sem sidebar/header, que é o que a impressão precisa.

```tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { BotaoImprimir } from "@/components/prontuario/botao-imprimir";
import { Button } from "@/components/ui/button";
import { exigirPermissao } from "@/lib/auth/server";
import {
  documentoParaImpressao,
  lerConteudoAtestado,
  lerConteudoReceita,
} from "@/lib/data/prontuario";
import { dataCurta, dataLonga, horaCurta, idade, somarDias } from "@/lib/format";

export const metadata = { title: "Documento do prontuário" };

export default async function DocumentoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const sessao = await exigirPermissao("prontuario.ver");
  const { id } = await params;
  const documento = await documentoParaImpressao(sessao, id);
  if (!documento) notFound();

  return (
    <main className="documento mx-auto flex min-h-screen w-full max-w-[720px] flex-col px-8 py-10">
      <div className="nao-imprimir mb-8 flex items-center justify-between">
        <Button
          asChild
          variant="ghost"
          size="md"
        >
          <Link
            href={
              documento.consultaId
                ? `/atendimento/${documento.consultaId}`
                : `/pacientes/${documento.pacienteId}`
            }
          >
            <ArrowLeft />
            Voltar
          </Link>
        </Button>
        <BotaoImprimir />
      </div>

      <header className="border-b border-divider pb-6">
        <p className="text-lg font-semibold">{documento.redeNome}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {documento.unidadeNome} · {documento.unidadeEndereco}
        </p>
      </header>

      <h1 className="mt-8 text-center text-xl font-semibold uppercase tracking-[0.08em]">
        {documento.tipo === "receita" ? "Receituário" : "Atestado médico"}
      </h1>
      <p className="mt-2 text-center text-sm text-muted-foreground">
        Paciente: {documento.pacienteNome} · {idade(documento.pacienteNascimento)}
      </p>

      {documento.tipo === "receita" ? (
        <CorpoReceita conteudo={documento.conteudo} />
      ) : (
        <CorpoAtestado conteudo={documento.conteudo} />
      )}

      <footer className="mt-auto pt-12 text-center text-sm">
        <p className="border-t border-divider pt-4 font-medium">
          {documento.autorNome}
        </p>
        <p className="mt-1 text-muted-foreground">
          Emitido em {dataLonga(documento.criadoEm)} às{" "}
          {horaCurta(documento.criadoEm)}
        </p>
      </footer>
    </main>
  );
}

function CorpoReceita({ conteudo }: { conteudo: unknown }) {
  const receita = lerConteudoReceita(conteudo);
  if (!receita) notFound(); // jsonb corrompido nunca vira papel impresso
  return (
    <ol className="mt-10 flex flex-col gap-6">
      {receita.itens.map((item, indice) => (
        <li key={indice} className="text-[15px] leading-relaxed">
          <p className="font-medium">
            {indice + 1}. {item.medicamento}
          </p>
          {item.posologia ? <p className="mt-1">{item.posologia}</p> : null}
          {item.instrucoes ? (
            <p className="mt-1 text-muted-foreground">{item.instrucoes}</p>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

function CorpoAtestado({ conteudo }: { conteudo: unknown }) {
  const atestado = lerConteudoAtestado(conteudo);
  if (!atestado) notFound();
  // Truque T12:00:00Z do repo — string YYYY-MM-DD não pode virar Date solta
  // (o fuso -03:00 desfaz um dia). somarDias já opera no mesmo formato.
  const inicio = new Date(`${atestado.inicio}T12:00:00Z`);
  const fim = somarDias(atestado.inicio, atestado.dias - 1);
  return (
    <div className="mt-10 text-[15px] leading-relaxed">
      <p>
        Atesto que o(a) paciente acima esteve sob cuidados médicos
        {atestado.cid ? ` (CID: ${atestado.cid})` : ""} pelo período de{" "}
        {atestado.dias} {atestado.dias === 1 ? "dia" : "dias"}, de{" "}
        {dataLonga(inicio)} a {dataCurta(new Date(`${fim}T12:00:00Z`))}.
      </p>
    </div>
  );
}
```

- [ ] **Step 3: CSS de impressão no fim de `src/app/globals.css`**

```css
/* Página imprimível do prontuário (Fase 4 — spec §5.3): a barra de ações
   some no papel; o fundo e a sombra ficam neutros. */
@media print {
  .nao-imprimir {
    display: none !important;
  }
  .documento {
    max-width: none;
    padding: 0;
  }
  body {
    background: #ffffff;
  }
}
```

- [ ] **Step 4: Verificar**

Run: `npm run typecheck`
Expected: PASS.

Navegação (ainda sem documento criado — verificação completa na Task 5; aqui só a rota):
1. Logado como médico, acessar `/prontuario/documentos/00000000-0000-0000-0000-000000000000` → tela de not-found do app (404, não 500).
2. Logado como recepção (Ana) → redireciona para `/sem-acesso` (middleware do prefixo `/prontuario`).

**Checkpoint:** página imprimível compilando e protegida.

---

### Task 5: Listagens na ficha e no atendimento

**Files:**
- Create: `src/components/prontuario/secao-documentos.tsx`
- Modify: `src/components/prontuario/secao-prontuario.tsx`
- Modify: `src/app/(app)/atendimento/[consultaId]/page.tsx`

**Interfaces:**
- Consumes: `documentosDoPaciente` + validadores (Task 1), `GerarReceitaDialog`/`GerarAtestadoDialog` (Task 3), `can` (`@/lib/permissions`), `Link/Button/Badge/Card/EstadoVazio`.
- Produces: `SecaoDocumentos({ sessao, pacienteId, consultaId?, rotulo? })`.

- [ ] **Step 1: Criar `src/components/prontuario/secao-documentos.tsx`**

```tsx
import Link from "next/link";

import { GerarAtestadoDialog } from "@/components/prontuario/gerar-atestado-dialog";
import { GerarReceitaDialog } from "@/components/prontuario/gerar-receita-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EstadoVazio } from "@/components/ui/feedback";
import type { Sessao } from "@/lib/auth/server";
import {
  documentosDoPaciente,
  lerConteudoAtestado,
  lerConteudoReceita,
  type DocumentoProntuario,
} from "@/lib/data/prontuario";
import { dataCurta, horaCurta } from "@/lib/format";
import { can } from "@/lib/permissions";

type Props = {
  sessao: Sessao;
  pacienteId: string;
  /** Presente = apenas documentos desta consulta (tela de atendimento). */
  consultaId?: string | null;
  rotulo?: string;
};

function resumoDoDocumento(documento: DocumentoProntuario): string {
  if (documento.tipo === "receita") {
    const receita = lerConteudoReceita(documento.conteudo);
    if (!receita) return "Receita (conteúdo não interpretado)";
    const primeiro = receita.itens[0]?.medicamento ?? "";
    const restantes = receita.itens.length - 1;
    return restantes > 0
      ? `${primeiro} + ${restantes} outro(s) item(ns)`
      : primeiro;
  }
  const atestado = lerConteudoAtestado(documento.conteudo);
  if (!atestado) return "Atestado (conteúdo não interpretado)";
  const dias =
    atestado.dias === 1 ? "1 dia" : `${atestado.dias} dias`;
  return `${dias} a partir de ${dataCurta(new Date(`${atestado.inicio}T12:00:00Z`))}`;
}

/** Receitas e atestados — spec §5.2 (ficha) e §5.1 (atendimento). */
export async function SecaoDocumentos({
  sessao,
  pacienteId,
  consultaId = null,
  rotulo = "Receitas e atestados",
}: Props) {
  const todos = await documentosDoPaciente(sessao, pacienteId);
  const documentos = consultaId
    ? todos.filter((documento) => documento.consultaId === consultaId)
    : todos;
  const podeGerar = can(sessao, "prontuario.documentar");

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>{rotulo}</CardTitle>
          <CardDescription>
            Documentos gerados no app e prontos para impressão.
          </CardDescription>
        </div>
        {podeGerar ? (
          <div className="flex gap-2">
            <GerarReceitaDialog
              pacienteId={pacienteId}
              consultaId={consultaId}
            />
            <GerarAtestadoDialog
              pacienteId={pacienteId}
              consultaId={consultaId}
            />
          </div>
        ) : null}
      </CardHeader>
      <CardContent className="px-0 pb-0">
        {documentos.length === 0 ? (
          <EstadoVazio
            titulo="Nenhum documento"
            descricao="Receitas e atestados gerados pelo médico aparecem aqui."
          />
        ) : (
          <ul className="flex flex-col">
            {documentos.map((documento) => (
              <li
                key={documento.id}
                className="flex items-center gap-4 border-b border-divider px-6 py-4 last:border-b-0"
              >
                <Badge tom={documento.tipo === "receita" ? "destaque" : "info"}>
                  {documento.tipo === "receita" ? "Receita" : "Atestado"}
                </Badge>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {resumoDoDocumento(documento)}
                  </p>
                  <p className="text-[13px] text-muted-foreground">
                    {dataCurta(documento.criadoEm)}{" "}
                    {horaCurta(documento.criadoEm)} · {documento.autorNome}
                  </p>
                </div>
                <Button asChild variant="ghost" size="sm">
                  <Link href={`/prontuario/documentos/${documento.id}`}>
                    Abrir
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 2: Ficha do paciente** — em `secao-prontuario.tsx`, importar `SecaoDocumentos` e renderizar após `<SecaoAnexos … />` (todos os documentos do paciente):

```tsx
      <SecaoDocumentos sessao={sessao} pacienteId={pacienteId} />
```

- [ ] **Step 3: Tela de atendimento** — em `src/app/(app)/atendimento/[consultaId]/page.tsx`, após o bloco de anexos (Fase 3), documentos **da consulta** (gerados já vinculados; independem da anotação existir):

(a) import:

```tsx
import { SecaoDocumentos } from "@/components/prontuario/secao-documentos";
```

(b) bloco:

```tsx
      <SecaoDocumentos
        sessao={sessao}
        pacienteId={consulta.pacienteId}
        consultaId={consulta.id}
        rotulo="Receitas e atestados do atendimento"
      />
```

- [ ] **Step 4: Verificar**

Run: `npm run typecheck && npm run lint`
Expected: PASS (lint: só os 2 pré-existentes).

**Checkpoint:** listagens com escopo; geração e leitura verificadas na Task 6.

---

### Task 6: Verificação final da fase (spec §7 estendido)

- [ ] **Step 1: Suite navegacional completa:**

1. Médico (Rafael) → `/atendimento/<id>` → **Gerar receita** com 2 itens → mensagem de sucesso; item listado com "Item 1 + 1 outro(s) item(ns)".
2. SQL: `select tipo, conteudo from prontuario_documentos order by criado_em desc limit 1` → jsonb `{"itens":[{…},{…}]}` com os textos exatos.
3. **Abrir** → `/prontuario/documentos/<id>` → cabeçalho (rede + unidade + endereço), título "Receituário", itens numerados, rodapé (autor + emissão); **Imprimir** → preview do navegador mostra o documento sem a barra de ações (`.nao-imprimir`) e sem sidebar (rota fora do `(app)`).
4. **Gerar atestado** com 3 dias + CID → página mostra o período correto: conferir a data final (`inicio + 2 dias`) contra `dataCurta(new Date('<fim>T12:00:00Z'))` — o dia não pode "andar para trás".
5. Atestado sem CID → frase sem o parêntese do CID.
6. Atendimento: documentos listados mostram **só** os da consulta (`consultaId` filter); ficha do paciente mostra **todos**.
7. Gestor (Marta): vê listagem na ficha, sem botões de gerar; consegue abrir documento.
8. Recepção (Ana): `/prontuario/documentos/<id>` → `/sem-acesso`.
9. Escopo: Rafael direto no documento de paciente sem consulta dele → 404 (not-found).
10. Regressão da Fase 1: salvar/editar anotação continua funcionando (o arquivo de actions cresceu).

- [ ] **Step 2: Gates finais**

Run: `npm run typecheck && npm run lint`
Expected: PASS / só os 2 pré-existentes.

- [ ] **Step 3: Registrar no ledger** — `Task N: complete (tests: … → …)` por task + rulings (página fora do `(app)`, validadores como única porta do jsonb, destino de unidade, `T12:00:00Z` nas datas).

**Checkpoint:** Fase 4 completa — spec §2 (receitas/atestados), §5.3 e §5.4 entregues. Módulo de prontuário fechado (Fases 1–4).
