# Polimento de UX — Ficha do paciente (visão do profissional) — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> **Rulings herdadas (Fases 1–4 do prontuário):** repo **não é Git** — ledger manual; gates por task = `npm run typecheck` → `npm run lint` → navegação Playwright/SQL; lint tem 2 erros pré-existentes (`sidebar.tsx:50`, `form-dialog.tsx:56`).

**Goal:** Reordenar e densificar a ficha do paciente para a visão do profissional — conteúdo clínico sobe para a posição 2, contato comprimido para o médico, anotações escaneáveis, correção contextual pós-travamento, listas responsivas.

**Architecture:** Tudo é reordenação/densificação de components existentes, sem novo subsistema. O `FichaClinicaCard` **sai** de `SecaoProntuario` e passa a ser renderizado direto pela página (precisa ser independente para subir de posição); `EstadoVazio` ganha variante `compacto`; `AnotacaoCard` ganha ações no header e o botão de correção contextual. Uma query nova pequena (`consultaAtendivelHoje`) dá o botão "Iniciar atendimento" no header.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript strict, Tailwind 4, UI própria (Card/Badge/Button/EstadoVazio).

**Spec:** Plano de polimento aprovado em chat (2026-11-29) — auditoria com screenshots desktop/mobile + código; sem arquivo de spec (caminho bounded). Ledger registra essa decisão. Referência dos achados: A1–A3 (P0), B1–B5 (P1), C1–C5 (P2).

## Global Constraints

- **Ambiente:** projeto em NTFS `C:`; dev server do `C:` na porta 3000 (conferir owner antes de navegar); disco C: ~98,5% cheio (reinício pode ser preciso).
- **Código e UI em pt-BR.**
- **Verificação:** `npm run typecheck` → `npm run lint` (só os 2 pré-existentes tolerados) → navegação Playwright/SQL.
- **Permissões (fonte `permissions.ts`):** `agenda.criar` = admin/gestor/recepcao (médico NÃO tem); `pacientes.ver_contato` = admin/gestor/recepcao (médico NÃO tem); `pacientes.ver_historico` = inclui médico; `prontuario.anotar`/`prontuario.ficha_editar` = só médico.
- **Pureza de render:** `Date.now()` no render de componente CLIENT viola `react-hooks/purity`; em server components é ok (padrão das Fases 1–4).
- **Nenhuma consulta sem escopo:** toda query filtra `rede_id` (+ `profissional_id` para médico).
- **UI:** verde `primary` só uma ação por tela; `cn`/tailwind-merge resolve conflito de classes (ex.: `rounded-full` sobre `rounded-control` do Badge).
- **Next 16:** dúvida de API → `node_modules/next/dist/docs/`.

## Interfaces entre tasks (pre-flight)

- Task 1 → 2: `consultaAtendivelHoje(sessao, pacienteId): Promise<{ id: string } | null>` ✓
- Task 2 → 3: `SecaoProntuario` perde o bloco FichaClinicaCard (página o renderiza); props de `AnotacaoCard` mudam em Task 3 e `secao-prontuario.tsx` atualiza no mesmo task ✓
- Task 4 → 5: `EstadoVazio({ ..., compacto?: boolean })` ✓

## File Structure

```
src/lib/data/prontuario.ts               # +consultaAtendivelHoje (Task 1)
src/app/(app)/pacientes/[id]/page.tsx    # A1 reorder, A2 contato, B4 badge, C1 ação, C2 rótulo, C5 rodapé, B2 rows (Tasks 2 e 5)
src/components/prontuario/secao-prontuario.tsx  # −FichaClinicaCard, +podeAnotar no AnotacaoCard (Tasks 2–3)
src/components/prontuario/anotacao-card.tsx     # B1 densidade, A3 correção, B5 ver consulta (Task 3)
src/components/ui/feedback.tsx           # +compacto no EstadoVazio (Task 4)
src/components/prontuario/secao-anexos.tsx      # +compacto (Task 4)
src/components/prontuario/secao-documentos.tsx  # +compacto +B2 rows (Tasks 4–5)
src/components/prontuario/ficha-clinica-card.tsx # C3 chips (Task 4)
```

---

### Task 0: Ledger da fase

**Files:**
- Create: `.superpowers/sdd/2026-11-29-ux-polish-ficha/progress.md`

- [ ] **Step 1: Criar o ledger** com header padrão + nota: "Spec: plano de polimento aprovado em chat (sem arquivo de spec — caminho bounded)."

**Checkpoint:** ledger criado.

---

### Task 1: Query `consultaAtendivelHoje` (C1)

**Files:**
- Modify: `src/lib/data/prontuario.ts`

**Interfaces:**
- Produces (Task 2): `consultaAtendivelHoje(sessao: Sessao, pacienteId: string): Promise<{ id: string } | null>` — primeira consulta `agendado`/`confirmado` DE HOJE do próprio médico, por hora ascendente.

- [ ] **Step 1: Imports** — no topo de `data/prontuario.ts`, ajustar o import de `drizzle-orm` para incluir `asc`, `gte`, `lte` (inArray/já existem) e adicionar `import { chaveDia, limitesDoDia } from "@/lib/format";`

- [ ] **Step 2: Função no fim do arquivo**

```ts
/**
 * Consulta `agendado`/`confirmado` DE HOJE do próprio médico para este
 * paciente — base do botão "Iniciar atendimento" no header da ficha
 * (mesma regra do "Próximo paciente" do início). Null = nada atendível hoje.
 */
export async function consultaAtendivelHoje(
  sessao: Sessao,
  pacienteId: string,
): Promise<{ id: string } | null> {
  if (sessao.perfil !== "medico" || !sessao.profissionalId) return null;
  const { inicio, fim } = limitesDoDia(chaveDia());
  const [linha] = await db
    .select({ id: agendamentos.id })
    .from(agendamentos)
    .where(
      and(
        eq(agendamentos.redeId, sessao.redeId),
        eq(agendamentos.pacienteId, pacienteId),
        eq(agendamentos.profissionalId, sessao.profissionalId),
        inArray(agendamentos.status, ["agendado", "confirmado"]),
        gte(agendamentos.iniciaEm, inicio),
        lte(agendamentos.iniciaEm, fim),
      ),
    )
    .orderBy(asc(agendamentos.iniciaEm))
    .limit(1);
  return linha ?? null;
}
```

- [ ] **Step 3: Verificar**

Run: `npm run typecheck`
Expected: PASS.

**Checkpoint:** query compilando com escopo triplo (rede + paciente + profissional) e janela do dia.

---

### Task 2: Página da ficha — A1/A2/B4/C1/C2/C5

**Files:**
- Modify: `src/app/(app)/pacientes/[id]/page.tsx`
- Modify: `src/components/prontuario/secao-prontuario.tsx` (só remover o bloco FichaClinicaCard)

**Interfaces:**
- Consumes: `consultaAtendivelHoje` (Task 1), `fichaClinicaDoPaciente`/`FichaClinicaCard`/`EditarFichaClinicaDialog` (Fase 2), `statusAgendamentoRotulo` (`@/lib/format`, já existe), `mascaraCpf`.
- Produces: página com ordem Header → Aviso(médico) → Ficha clínica → (Contatos só p/ quem tem ver_contato) → Consultas → Histórico → SecaoProntuario → rodapé.

- [ ] **Step 1: Imports da página** — adicionar `DoorOpen` ao import de lucide; `statusAgendamentoRotulo` ao import de format; `FichaClinicaCard`, `EditarFichaClinicaDialog`, `fichaClinicaDoPaciente`, `consultaAtendivelHoje`.

- [ ] **Step 2: Dados no topo do componente** — após `podeAgendar`:

```tsx
  const podeAnotar = can(sessao, "prontuario.anotar");
  const podeEditarFicha = can(sessao, "prontuario.ficha_editar");
  const ficha = podeVerProntuario
    ? await fichaClinicaDoPaciente(sessao, paciente.id)
    : null;
  const consultaHoje = podeAnotar
    ? await consultaAtendivelHoje(sessao, paciente.id)
    : null;
```

- [ ] **Step 3: Header** — descrição ganha convênio (+ CPF para quem não vê contato), badge "Unimed" sai das ações; ação primária vira "Iniciar atendimento" quando houver consulta hoje:

```tsx
      <CabecalhoPagina
        titulo={paciente.nome}
        descricao={`${paciente.unidadeNome} · ${paciente.convenio ?? "Particular"} · ${idade(paciente.dataNascimento)}${podeVerContato ? "" : ` · CPF ${mascaraCpf(paciente.cpf)}`} · no cadastro desde ${dataCurta(paciente.criadoEm)}`}
        acaoPrimaria={
          consultaHoje ? (
            <Button asChild variant="primary" size="md">
              <Link href={`/atendimento/${consultaHoje.id}`}>
                <DoorOpen />
                Iniciar atendimento
              </Link>
            </Button>
          ) : podeAgendar ? (
            <NovoAgendamentoDialog /* props existentes inalteradas */ />
          ) : null
        }
        acoesSecundarias={
          <Button asChild variant="ghost" size="md">
            <Link href="/pacientes">Voltar para a lista</Link>
          </Button>
        }
      />
```

(As props do `NovoAgendamentoDialog` permanecem exatamente as de hoje.)

- [ ] **Step 4: Aviso** — mantém-se como está (só para quem não tem `ver_contato`).

- [ ] **Step 5: Reordenar blocos** — nova ordem no JSX: Aviso → **Ficha clínica** → (card Contatos, só `podeVerContato`) → Consultas marcadas → Histórico → `SecaoProntuario` → rodapé. O card Ficha clínica entra direto na página:

```tsx
      {ficha ? (
        <FichaClinicaCard
          ficha={ficha}
          acaoEditar={
            podeEditarFicha ? (
              <EditarFichaClinicaDialog pacienteId={paciente.id} ficha={ficha} />
            ) : null
          }
        />
      ) : null}
```

O card **Dados de contato** inteiro passa a renderizar apenas com `podeVerContato` (condition wrapping) — médicos veem só a linha de metadados do header; o conteúdo interno fica inalterado.

- [ ] **Step 6: C2 — rótulo real do status** nas rows de `futuras` (e `passadas` mantém):

```tsx
                  <Badge
                    tom={
                      c.status === "confirmado"
                        ? "sucesso"
                        : c.status === "atendido"
                          ? "neutro"
                          : "destaque"
                    }
                  >
                    {statusAgendamentoRotulo(c.status)}
                  </Badge>
```

- [ ] **Step 7: C5 — rodapé** — remover o botão "Buscar outro paciente"; manter "Ver agenda da unidade".

- [ ] **Step 8: `secao-prontuario.tsx`** — remover o bloco `{ficha ? (<FichaClinicaCard …/>) : null}` e os imports de `FichaClinicaCard`/`EditarFichaClinicaDialog`/`fichaClinicaDoPaciente`/`podeEditarFicha` (a seção fica só com anotações + anexos + documentos).

- [ ] **Step 9: Verificar**

Run: `npm run typecheck && npm run lint`
Expected: PASS / só os 2 pré-existentes.

Navegação (Rafael, Marina): Ficha clínica é o 1º card após o header; header sem badge, com CPF na descrição; card de contatos ausente para médico e presente para recepção (Ana); badge da consulta futura mostra o status real.

**Checkpoint:** hierarquia clínica no topo; perfil muda o que aparece sem quebrar ninguém.

---

### Task 3: AnotacaoCard — B1/A3/B5

**Files:**
- Modify: `src/components/prontuario/anotacao-card.tsx`
- Modify: `src/components/prontuario/secao-prontuario.tsx` (passar `podeAnotar`)

**Interfaces:**
- Consumes: `tituloDoDia` (`@/lib/format`), `NovaAnotacaoDialog` (props `{ pacienteId, consultaId?, rotuloBotao? }`).
- Produces: `AnotacaoCard({ anotacao, versoes, podeEditar, podeAnotar })`.

- [ ] **Step 1: Props e header** — `podeAnotar: boolean` novo; data relativa; ações à direita:

```tsx
import Link from "next/link";

import { NovaAnotacaoDialog } from "@/components/prontuario/nova-anotacao-dialog";
import { Button } from "@/components/ui/button";
import { anotacaoEditavel, type AnotacaoProntuario, type VersaoProntuario } from "@/lib/data/prontuario";
import { horaCurta, tituloDoDia } from "@/lib/format";

type Props = {
  anotacao: AnotacaoProntuario;
  versoes: VersaoProntuario[];
  podeEditar: boolean;
  podeAnotar: boolean;
};

export function AnotacaoCard({ anotacao, versoes, podeEditar, podeAnotar }: Props) {
  const editavel = podeEditar && anotacaoEditavel(anotacao, anotacao.autorId);

  return (
    <li className="border-b border-divider px-6 py-5 last:border-b-0">
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm font-medium">
          {tituloDoDia(anotacao.criadoEm)} · {horaCurta(anotacao.criadoEm)}
        </p>
        <Badge tom="neutro">{anotacao.autorNome}</Badge>
        {anotacao.consultaId ? null : <Badge tom="destaque">Avulsa</Badge>}
        {versoes.length > 0 ? (
          <Badge tom="neutro">{versoes.length + 1} {versoes.length === 0 ? "versão" : "versões"}</Badge>
        ) : null}
        {podeAnotar && anotacao.consultaId ? (
          <Button asChild variant="ghost" size="sm">
            <Link href={`/atendimento/${anotacao.consultaId}`}>Ver consulta</Link>
          </Button>
        ) : null}
        {editavel ? (
          <div className="ml-auto">
            <EditarAnotacaoDialog /* props existentes */ />
          </div>
        ) : null}
      </div>
      … dl inalterada …
```

(Badge de versões: `{versoes.length + 1} versões` — plural correto; remove-se "versão(ões)".)

- [ ] **Step 2: Correção contextual (A3)** — o bloco de ações de baixo troca o texto morto por botão quando é correção de consulta:

```tsx
      {podeAnotar && !editavel ? (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <span className="text-[13px] text-muted-foreground">
            Janela de 24h encerrada.
          </span>
          {anotacao.consultaId ? (
            <NovaAnotacaoDialog
              pacienteId={anotacao.pacienteId}
              consultaId={anotacao.consultaId}
              rotuloBotao="Nova anotação (correção)"
            />
          ) : null}
        </div>
      ) : null}
```

- [ ] **Step 3: `secao-prontuario.tsx`** — passar `podeAnotar` ao card: `<AnotacaoCard … podeEditar={podeAnotar && anotacao.autorId === sessao.id} podeAnotar={podeAnotar} />`.

- [ ] **Step 4: Verificar**

Run: `npm run typecheck && npm run lint`
Expected: PASS / só os 2 pré-existentes.

Navegação (Rafael, Marina): datas "Hoje · HH:MM"; badge "2 versões"; "Ver consulta" nas vinculadas; anotação de 19:41 (janela encerrada) mostra botão "Nova anotação (correção)" → dialog com consultaId → registra 2ª correção (SQL conta 3 anotações da consulta). Gestor (Marta): sem Ver consulta, sem Editar, sem correção.

**Checkpoint:** anotação expirada tem caminho de correção na ficha.

---

### Task 4: EstadoVazio compacto (B3) + chips (C3)

**Files:**
- Modify: `src/components/ui/feedback.tsx`
- Modify: `src/components/prontuario/secao-anexos.tsx`, `secao-documentos.tsx`, `ficha-clinica-card.tsx`

- [ ] **Step 1: Variante compacta** — `EstadoVazio` ganha `compacto?: boolean`; no início do componente:

```tsx
  if (compacto) {
    return (
      <div className="px-6 py-4">
        <p className="text-sm font-medium">{titulo}</p>
        <p className="mt-0.5 text-[13px] text-muted-foreground">{descricao}</p>
        {acao ? <div className="mt-2">{acao}</div> : null}
      </div>
    );
  }
```

- [ ] **Step 2: Aplicar** — `compacto` nos EstadoVazio de `secao-anexos.tsx` e `secao-documentos.tsx`.

- [ ] **Step 3: Chips (C3)** — em `ficha-clinica-card.tsx`, os Badge de valores ganham `className="rounded-full"` (mantém toms; tailwind-merge resolve o conflito com `rounded-control`).

- [ ] **Step 4: Verificar**

Run: `npm run typecheck && npm run lint`
Expected: PASS / só os 2 pré-existentes.

Navegação: seção Anexos vazia ocupa ~1/3 da altura anterior; chips da ficha clínica em pílula.

**Checkpoint:** estados vazios densos; valores como chips.

---

### Task 5: Responsividade das listas (B2)

**Files:**
- Modify: `src/app/(app)/pacientes/[id]/page.tsx` (rows de futuras e passadas)
- Modify: `src/components/prontuario/secao-documentos.tsx` (rows de documentos)

- [ ] **Step 1: Rows de consultas/histórico** — trocar `<li className="flex items-center gap-4 …">` por:

```tsx
                <li className="flex flex-col gap-1 border-b border-divider px-6 py-4 sm:flex-row sm:items-center sm:gap-4">
                  <p className="text-sm font-medium sm:w-32 sm:shrink-0">
                    {dataCurta(c.iniciaEm)} · {horaCurta(c.iniciaEm)}
                  </p>
                  <div className="min-w-0 flex-1"> … inalterado … </div>
                  <Badge className="shrink-0 self-start sm:self-auto" …> … </Badge>
                </li>
```

(no histórico, mesma troca — a coluna `w-28` vira `sm:w-28`.)

- [ ] **Step 2: Rows de documentos** — título wrapa no mobile, trunca no desktop:

```tsx
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium sm:truncate">
                    {resumoDoDocumento(documento)}
                  </p>
                  … data/autor inalterados …
                </div>
                <Badge className="shrink-0" …> … </Badge>
```

- [ ] **Step 3: Verificar**

Run: `npm run typecheck && npm run lint`
Expected: PASS.

Navegação mobile (390×844): data da consulta visível em linha própria; badges não quebram linha; título do documento wrapa até 2 linhas.

**Checkpoint:** listas legíveis em 390px.

---

### Task 6: Verificação final da fase

- [ ] **Step 1: Suíte navegacional** (desktop + mobile):
  1. Médico/Rafael-Marina: ordem nova (ficha clínica em 2º), header com CPF, sem card de contatos, badge do status real, rodapé com 1 link.
  2. Header: paciente **com** consulta hoje (criar via SQL `update agendamentos set status='agendado' where id='fd9814e8-…'`) → botão "Iniciar atendimento" aparece; consulta amanhã não aparece.
  3. Anotações: data relativa, "N versões", "Ver consulta", correção contextual funciona (SQL).
  4. Gestor/Marta: card de contatos completo presente, sem ações de prontuário, sem "Ver consulta".
  5. Recepção/Ana: ficha clínica NÃO aparece (podeVerProntuario=false), contatos completos, histórico bloqueado card.
  6. Mobile 390px: todas as listas legíveis, anotações empilhadas.
  7. Regressão: salvar/editar anotação e gerar documento continuam funcionando.
- [ ] **Step 2: Gates finais** — typecheck PASS; lint só os 2 pré-existentes.
- [ ] **Step 3: Ledger** — completar tasks + rulings; relatório final com screenshots antes/depois.

**Checkpoint:** polimento completo, sem regressão nos fluxos das Fases 1–4.
