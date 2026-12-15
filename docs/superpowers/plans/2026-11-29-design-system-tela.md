# Tela de referência do Design System (/design-system) — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> **Rulings herdadas (prontuário + UX-polish):** repo **não é Git** — ledger manual; gates por task = `npm run typecheck` → `npm run lint` → navegação Playwright/SQL; lint tem 2 erros pré-existentes (`sidebar.tsx:50`, `form-dialog.tsx:56`).

**Goal:** Uma tela `/design-system` que cataloga TODOS os tokens e componentes visuais do projeto como referência viva para construção de qualquer tela nova — e a regra de processo: quando algo novo precisar existir, entra primeiro no design system.

**Architecture:** Página única dentro do shell `(app)` composta por **seções independentes** (`src/components/design-system/`), cada uma renderizando exemplos VIVOS dos componentes reais (imports dos mesmos arquivos `src/components/ui/*` — zero duplicação). Tokens exibidos via `var(--token)` inline (mudar `globals.css` muda a referência automaticamente). Sumário com âncoras no topo. Uma action demonstrativa serve os exemplos de FormDialog/Toast.

**Tech Stack:** Next.js 16 App Router, React 19, Tailwind 4 (`@theme inline`), TypeScript strict, componentes existentes de `src/components/ui/*`.

**Spec:** Requisito aprovado em chat (2026-11-29) — "tela com todo o design system do projeto que servirá de referência na construção de todo projeto; sempre que precisar criar algo que não existir, atualizar o design system". Sem arquivo de spec (caminho bounded); ledger registra.

## Global Constraints

- **A REGRA VIVA (vai para o AGENTS.md e para o topo da tela):** `/design-system` é a única referência visual. Antes de construir qualquer UI, consulte-a. Componente/tokens novos: (1) implementar em `src/components/ui/*` ou `globals.css`, (2) adicionar exemplo na tela, (3) só então usar. Componente renderizado em qualquer tela mas ausente de `/design-system` = falha de processo.
- **Verde `#0E7C66` (`variant="primary"`)** é a única cor de ação primária — a própria tela obedece (exatamente um primary visível por seção quando fizer sentido).
- **Código e UI em pt-BR.** Token names em inglês (são código).
- **`src/lib/permissions.ts` é importado pelo middleware (edge):** sem banco/React.
- **Verificação:** `npm run typecheck` → `npm run lint` (2 pré-existentes tolerados) → navegação Playwright.
- **Fonte padrão:** Geist Sans/Mono via `next/font` (já implementado) — a seção Tipografia documenta a escala existente.
- **Higiene de tokens (Task 3):** o `body` do `globals.css` declara `"Inter"` primeiro na stack de fonte — alinhar para Geist (a utility `font-sans` já vence, mas a base não pode apontar para fonte que não existe).
- **Nenhuma rota sem guarda:** nova entrada em `ROTAS_PROTEGIDAS` + `exigirPermissao` na página.
- **Next 16:** dúvida de API → `node_modules/next/dist/docs/`.

## Interfaces entre tasks (pre-flight)

- Task 1 → 2: ação `designsystem.ver` na matriz + rota em `ROTAS_PROTEGIDAS` (sem item de menu) — a página consome via `exigirPermissao` ✓
- Task 2 → 3/4/5/6: `Bloco({ titulo, descricao, children, id? })` é o wrapper padrão de exemplo; página compõe as seções na ordem do sumário ✓
- Task 5 → 4/5: `acaoDemonstrativa` (`src/lib/actions/design-system.ts`) usada pelo FormDialog de exemplo ✓

## File Structure

```
src/lib/permissions.ts                # +designsystem.ver (admin_rede) + rota /design-system (Task 1)
src/app/globals.css                   # higiene: body font stack Geist-first (Task 3)
src/app/(app)/design-system/page.tsx  # página: exigirPermissao + sumário + seções (Task 2)
src/components/design-system/
  bloco.tsx                           # wrapper de exemplo: título + descrição + área de preview (Task 2)
  secao-tokens.tsx                    # cores (swatches var(--token)), raios, sombras, fonte (Task 3)
  secao-tipografia.tsx                # escala tipográfica existente (Task 3)
  secao-botoes.tsx                    # Button (variantes × tamanhos), Badge/Dot, Indicador (Task 4)
  secao-formularios.tsx               # Field/Input/Textarea/Select, FormDialog (vivo), Dialog base (Task 5)
  secao-cards-feedback.tsx            # Card, Aviso, EstadoVazio (2 variantes), EstadoErro, Skeleton, Toast (Task 6)
  secao-padroes.tsx                   # padrões de página (CabecalhoPagina, listas, estados) + REGRAS (Task 6)
src/lib/actions/design-system.ts      # acaoDemonstrativa p/ exemplos vivos (Task 5)
AGENTS.md                             # seção "Design system vivo" (Task 1)
```

Decisões de escopo: NÃO cria componentes novos (cataloga os existentes); NÃO entra no menu lateral (acesso por URL direta — material de referência, não funcionalidade de clínica); NÃO cataloga o Sidebar em si (padrão de shell, documentado textualmente em Padrões).

---

### Task 0: Ledger da fase

**Files:**
- Create: `.superpowers/sdd/2026-11-29-design-system/progress.md`

- [ ] **Step 1: Criar o ledger** com header padrão + nota "Spec: requisito aprovado em chat, sem arquivo de spec (bounded)."

**Checkpoint:** ledger criado.

---

### Task 1: Permissão + rota + regra viva no AGENTS.md

**Files:**
- Modify: `src/lib/permissions.ts`
- Modify: `AGENTS.md`

**Interfaces:**
- Produces (Task 2): ação `"designsystem.ver"` na union `Acao` e matriz; rota `{ prefixo: "/design-system", acao: "designsystem.ver" }` em `ROTAS_PROTEGIDAS`.

- [ ] **Step 1: Union `Acao`** — adicionar `"designsystem.ver"` ao fim da union.

- [ ] **Step 2: Matriz** — antes de `"configuracoes.ver":`:

```ts
  // Design system: referência visual viva (material de construção, não
  // funcionalidade de clínica). Admin da rede mantém.
  "designsystem.ver": ["admin_rede"],
```

- [ ] **Step 3: `ROTAS_PROTEGIDAS`** — adicionar `{ prefixo: "/design-system", acao: "designsystem.ver" }` (o middleware bloqueia perfis sem a ação).

- [ ] **Step 4: AGENTS.md** — nova seção após "Server actions e UI":

```markdown
## Design system vivo

- `/design-system` é a **referência única** do visual do projeto (tokens, tipografia,
  componentes e padrões) — visível para `admin_rede`.
- Antes de construir qualquer UI: consulte a tela. Componente novo: implemente em
  `src/components/ui/*` (ou token em `globals.css`), **adicione o exemplo na tela
  /design-system** e só então use. Componente renderizado em qualquer tela mas
  ausente de /design-system = falha de processo.
- Swatches da tela de referência usam `var(--token)` inline: mudar `globals.css`
  atualiza a referência automaticamente.
```

- [ ] **Step 5: Verificar**

Run: `npm run typecheck`
Expected: PASS (a rota ainda não existe — o middleware só compara prefixo).

**Checkpoint:** permissão e rota prontas; regra viva documentada.

---

### Task 2: Página + wrapper `Bloco` + sumário

**Files:**
- Create: `src/app/(app)/design-system/page.tsx`
- Create: `src/components/design-system/bloco.tsx`

**Interfaces:**
- Consumes: `exigirPermissao("designsystem.ver")` (Task 1); seções (Tasks 3–6).
- Produces: `Bloco({ id: string; titulo: string; descricao: string; children })` — card de exemplo usado por TODAS as seções: título âncora + descrição de uso + área de preview `rounded-card border border-divider p-5`.

- [ ] **Step 1: `src/components/design-system/bloco.tsx`**

```tsx
import type * as React from "react";

import { cn } from "@/lib/utils";

/**
 * Bloco de exemplo do design system: título (âncora), descrição de uso e
 * área de preview. Todo exemplo de componente/token vive dentro de um Bloco.
 */
export function Bloco({
  id,
  titulo,
  descricao,
  children,
  className,
}: {
  id: string;
  titulo: string;
  descricao: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className="scroll-mt-24">
      <div className="mb-3">
        <h2 className="text-lg font-semibold tracking-[-0.01em]">
          {titulo}
        </h2>
        <p className="mt-1 max-w-[70ch] text-sm text-muted-foreground">
          {descricao}
        </p>
      </div>
      <div
        className={cn(
          "rounded-card border border-divider bg-surface p-5 shadow-card",
          className,
        )}
      >
        {children}
      </div>
    </section>
  );
}
```

- [ ] **Step 2: `src/app/(app)/design-system/page.tsx`** — sumário fixo + seções (imports das Tasks 3–6; criar a página já apontando para os arquivos que as tasks seguintes criam, na ordem: tokens → tipografia → botões → formulários → cards/feedback → padrões):

```tsx
import { CabecalhoPagina } from "@/components/app/page-header";
import { Bloco } from "@/components/design-system/bloco";
import { SecaoBotoes } from "@/components/design-system/secao-botoes";
import { SecaoCardsFeedback } from "@/components/design-system/secao-cards-feedback";
import { SecaoFormularios } from "@/components/design-system/secao-formularios";
import { SecaoPadroes } from "@/components/design-system/secao-padroes";
import { SecaoTipografia } from "@/components/design-system/secao-tipografia";
import { SecaoTokens } from "@/components/design-system/secao-tokens";
import { Aviso } from "@/components/ui/feedback";
import { exigirPermissao } from "@/lib/auth/server";

export const metadata = { title: "Design system" };

const SUMARIO = [
  { id: "regras", rotulo: "Regras de uso" },
  { id: "cores", rotulo: "Cores e tokens" },
  { id: "tipografia", rotulo: "Tipografia" },
  { id: "botoes", rotulo: "Botões e badges" },
  { id: "formularios", rotulo: "Formulários e overlays" },
  { id: "cards-feedback", rotulo: "Cards e feedback" },
  { id: "padroes", rotulo: "Padrões de página" },
];

export default async function DesignSystemPage() {
  await exigirPermissao("designsystem.ver");

  return (
    <>
      <CabecalhoPagina
        titulo="Design system"
        descricao="Referência viva do visual do projeto. Antes de construir qualquer tela, comece por aqui — componente novo entra nesta referência antes de ser usado."
      />

      <nav className="flex flex-wrap gap-2">
        {SUMARIO.map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            className="rounded-control bg-surface px-3 py-1.5 text-[13px] font-medium shadow-card hover:bg-muted"
          >
            {item.rotulo}
          </a>
        ))}
      </nav>

      <Aviso tom="info" titulo="Regra viva">
        Toda UI nova deve usar o que está nesta referência. Quando algo não
        existir: implemente em <code>src/components/ui/*</code> ou{" "}
        <code>globals.css</code>, adicione o exemplo aqui, e só então use.
        Componente usado fora da referência é falha de processo.
      </Aviso>

      <SecaoPadroes />
      <SecaoTokens />
      <SecaoTipografia />
      <SecaoBotoes />
      <SecaoFormularios />
      <SecaoCardsFeedback />

      <Bloco id="regras" titulo="Regras de uso" descricao="As regras não negociáveis do visual — elas valem para qualquer tela do projeto.">
        <ul className="list-disc pl-5 text-sm">
          <li>Verde <code>primary</code> é a ÚNICA ação primária da tela — todo o resto é secundário/ghost.</li>
          <li>Dados de pacientes: sempre mascarados nas listas (LGPD); revelação é interação explícita.</li>
          <li>Estados vazios dizem o que fazer a seguir; erros dizem o próximo passo.</li>
          <li>Nenhuma consulta sem escopo (<code>rede_id</code> + unidade/profissional).</li>
          <li>Datas em pt-BR no fuso de São Paulo (format.ts); nunca Date solto em render de client component.</li>
          <li>Ícones só de lucide-react — nunca emoji como ícone.</li>
        </ul>
      </Bloco>
    </>
  );
}
```

> Durante Tasks 3–6 o typecheck quebra até as seções existirem — criar as seções em ordem e só validar typecheck no fim da Task 6 (ou criar arquivos vazios-stub logo após Task 2: export default function vazio; escolha do executor — recomendado stub, validando cada task).

- [ ] **Step 3: Verificar** (com stubs) — `npm run typecheck` PASS.

**Checkpoint:** rota composta com sumário e wrapper padrão.

---

### Task 3: Seções Tokens + Tipografia (+ higiene de fonte)

**Files:**
- Create: `src/components/design-system/secao-tokens.tsx`
- Create: `src/components/design-system/secao-tipografia.tsx`
- Modify: `src/app/globals.css` (stack do body Geist-first)

**Interfaces:**
- Produces: `SecaoTokens()` e `SecaoTipografia()` — server components sem estado.

- [ ] **Step 1: Higiene** — no bloco `body` do `globals.css`, trocar a stack por:

```css
    font-family:
      var(--font-geist-sans, "Geist"), ui-sans-serif, system-ui,
      -apple-system, "Segoe UI", Roboto, sans-serif;
```

- [ ] **Step 2: `secao-tokens.tsx`** — um container com heading da seção + Blocos: **Cores base** (background/surface/foreground/muted/muted-foreground/divider), **Ação** (primary/primary-hover/primary-foreground/primary-soft/primary-soft-foreground), **Sidebar**, **Estados** (success/warning/destructive/info + soft), **Raios e sombras** (rounded-card/rounded-control, shadow-card/shadow-overlay). Swatches com `style={{ backgroundColor: "var(--token)" }}` + nome do token + uso — NUNCA hex hardcoded (fonte única = globals.css). Padrão de swatch:

```tsx
import { Bloco } from "@/components/design-system/bloco";

const CORES_BASE = [
  { token: "--background", uso: "Fundo da aplicação (60%)" },
  { token: "--surface", uso: "Superfície de cards (30%)" },
  { token: "--foreground", uso: "Texto principal" },
  { token: "--muted", uso: "Preenchimentos discretos" },
  { token: "--muted-foreground", uso: "Texto secundário" },
  { token: "--divider", uso: "Linhas de separação" },
];

export function SecaoTokens() {
  return (
    <>
      <h2 className="text-base font-semibold">Tokens</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Fonte única: <code>globals.css</code>. Os swatches leem as variáveis —
        mudar o token atualiza esta referência automaticamente.
      </p>
      <Bloco id="cores" titulo="Cores base (60/30)" descricao="…">
        <div className="grid gap-3 sm:grid-cols-3">
          {CORES_BASE.map((cor) => (
            <div key={cor.token} className="flex items-center gap-3">
              <span
                className="size-10 shrink-0 rounded-control border border-divider"
                style={{ backgroundColor: `var(${cor.token})` }}
              />
              <div className="min-w-0">
                <p className="text-sm font-medium">{cor.token}</p>
                <p className="text-[13px] text-muted-foreground">{cor.uso}</p>
              </div>
            </div>
          ))}
        </div>
      </Bloco>
      … Blocos de Ação / Sidebar / Estados (mesma estrutura) / Raios e sombras …
    </>
  );
}
```

- [ ] **Step 3: `secao-tipografia.tsx`** — amostras da escala REAL em uso (cada amostra renderiza o texto no estilo + o spec ao lado): h1 `text-2xl font-semibold tracking-[-0.02em]`; título de card `text-base font-semibold tracking-[-0.01em]`; corpo `text-sm`; secundário `text-[13px] text-muted-foreground`; rótulo `text-[12px] uppercase tracking-[0.04em]`; destaque numérico `text-2xl font-semibold` (Indicador); nota sobre Geist Sans/Mono (`font-mono` para código).

- [ ] **Step 4: Verificar** — `npm run typecheck && npm run lint`; navegar `/design-system` como Carlos → seções de tokens com swatches corretos e tipografia Geist.

**Checkpoint:** referência de tokens viva (var-driven) e tipografia documentada.

---

### Task 4: Seção Botões/Badges/Indicador

**Files:**
- Create: `src/components/design-system/secao-botoes.tsx`

**Interfaces:**
- Consumes: `Button`, `Badge`, `Dot`, `Indicador` (todos existentes).

- [ ] **Step 1: Seção** — Blocos:
  - **Button — variantes**: grid com as 6 variantes (`primary`/`secondary`/`ghost`/`soft`/`destructive`/`link`) + descrição de quando usar cada uma (primary = 1 por tela).
  - **Button — tamanhos e ícone**: `sm`/`md`/`lg`/`icon` + exemplo com ícone (lucide) e `asChild` com Link.
  - **Badge — estados**: os 6 toms com exemplo de uso (status, não valor).
  - **Dot + Badge**: par indicador+texto.
  - **Indicador**: número grande com tom e observação.
  Cada exemplo usa o componente REAL importado de `@/components/ui/*`.

- [ ] **Step 2: Verificar** — typecheck/lint; navegação (botões renderizam, nenhum erro de console).

**Checkpoint:** catálogo de ações completo.

---

### Task 5: Seção Formulários + action demonstrativa

**Files:**
- Create: `src/lib/actions/design-system.ts`
- Create: `src/components/design-system/secao-formularios.tsx`

**Interfaces:**
- Consumes: `Field/Input/Textarea/Select/Label`, `FormDialog` (com `icone`), `Dialog*/DialogTitulo/DialogDescricao`, `toast`.
- Produces: `acaoDemonstrativa(estado: EstadoAcao, formData: FormData): Promise<EstadoAcao>` — retorna `ok("Exemplo executado.")` (design-system não tem escrita real).

- [ ] **Step 1: `src/lib/actions/design-system.ts`**

```ts
"use server";

import { ok } from "@/lib/actions/helpers";
import type { EstadoAcao } from "@/components/ui/form-dialog";

/** Action de exemplo para os diálogos vivos do design system. */
export async function acaoDemonstrativa(
  _estado: EstadoAcao,
  _formData: FormData,
): Promise<EstadoAcao> {
  return ok("Exemplo executado — nenhum dado foi gravado.");
}
```

- [ ] **Step 2: Seção** — Blocos:
  - **Campo com Field**: `Field(label, htmlFor, ajuda)` + `Input` com placeholder (exemplo real de formulário de clínica: "Nome do paciente").
  - **Textarea / Select / Label**: usos isolados com exemplo.
  - **FormDialog (vivo)**: `FormDialog` com `acaoDemonstrativa`, `icone={<Pencil />}` e Field dentro — abre, valida, mostra sucesso e fecha (comportamento real).
  - **Dialog base**: exemplo com `DialogTrigger` + `DialogContent` + Titulo/Descricao (para overlays que não são form).
  - **Toast**: client component `ExemploToast` (novo, dentro do arquivo da seção com `"use client"` no subcomponente ou arquivo separado `exemplo-toast.tsx`) — botão chama `toast("Mensagem de exemplo", "sucesso")` e outro `"info"`.
  - Regra textual: erros de action voltam como `Aviso tom="erro"` dentro do form; sucesso fecha o dialog.

- [ ] **Step 3: Verificar** — typecheck/lint; navegação: abrir FormDialog de exemplo → salvar → toast/fechar; Toast de exemplo dispara.

**Checkpoint:** formulários e overlays catalogados com comportamento vivo.

---

### Task 6: Seção Cards/Feedback + Padrões de página

**Files:**
- Create: `src/components/design-system/secao-cards-feedback.tsx`
- Create: `src/components/design-system/secao-padroes.tsx`

**Interfaces:**
- Consumes: `Card*`, `Aviso`, `EstadoVazio` (+`compacto`), `EstadoErro`, `EstadoCarregandoLista`, `Skeleton`, `CabecalhoPagina`, `Indicador`.

- [ ] **Step 1: `secao-cards-feedback.tsx`** — Blocos:
  - **Card**: anatomia (Header/Title/Description/Content) com exemplo real; nota de que `CardHeader` aceita ação à direita (`ml-auto`).
  - **Aviso**: os 4 toms (info/erro/alerta/sucesso) com copy que explica o próximo passo.
  - **EstadoVazio**: variante completa (com ícone) e `compacto`.
  - **EstadoErro** + **EstadoCarregandoLista** + **Skeleton**.
- [ ] **Step 2: `secao-padroes.tsx`** — Blocos:
  - **CabecalhoPagina**: exemplo vivo (ação primária + secundárias) + regra do verde único.
  - **Listas**: padrão `li` com `border-b border-divider px-6 py-4`, responsividade `flex-col sm:flex-row`, badge `shrink-0 self-start sm:self-auto`.
  - **Máscaras LGPD**: `mascaraCpf/Telefone/Email` renderizados (valores de exemplo) + regra de revelação explícita.
  - **Datas**: `dataCurta/dataCompleta/dataLonga/horaCurta` com "Hoje · HH:MM" (format.ts como fonte única).
  - **Navegação (Sidebar)**: documentação textual do shell (grafite, item ativo, mobile hamburger) — sem reimplementação.

- [ ] **Step 3: Verificar** — typecheck/lint.

**Checkpoint:** catálogo completo — tokens → componentes → padrões.

---

### Task 7: Verificação final da fase

- [ ] **Step 1: Navegação** (login Carlos/admin):
  1. `/design-system` → sumário navega por âncoras; todas as seções renderizam sem erro de console.
  2. Swatches mudam se o token mudar (teste rápido: alterar temporariamente `--primary`, recarregar, ver o swatch, reverter).
  3. FormDialog de exemplo abre/salva/fecha; Toast dispara.
  4. Perfis: Rafael (médico) → `/design-system` = `/sem-acesso` (admin-only).
  5. Mobile 390px: sumário quebra em linhas, blocos legíveis.
  6. Regressão: ficha e atendimento continuam intactos.
- [ ] **Step 2: Gates finais** — typecheck PASS; lint só os 2 pré-existentes.
- [ ] **Step 3: Ledger** — tasks + rulings + relatório final com screenshot.

**Checkpoint:** design system vivo no ar — referência única para as próximas construções.
