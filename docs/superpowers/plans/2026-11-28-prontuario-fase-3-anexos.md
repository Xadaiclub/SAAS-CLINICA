# Prontuário do Paciente (Fase 3) — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> **Rulings herdadas da Fase 1** (ver `.superpowers/sdd/2026-11-28-prontuario-fase-1/progress.md`): repo **não é Git** — ledger manual por fase; sub-skills TDD/verification não existem — gates por task = `npm run typecheck` → `npm run lint` → navegação Playwright/SQL (spec §7); lint tem **2 erros pré-existentes** (`sidebar.tsx:50`, `form-dialog.tsx:56`).

**Goal:** Anexos de documentos (PDF/JPG/PNG até 10 MB) no prontuário do paciente, armazenados em filesystem local (`ANEXOS_DIR`) com metadados no Postgres, upload pelo médico (vinculado à anotação do atendimento ou avulso na ficha), download por rota com guarda própria e exclusão na janela de 24h — spec §2, §5.1, §5.2, §5.4.

**Architecture:** As tabelas já existem (`prontuario_anexos`, criada na Fase 1) e o RLS 0005 já as cobre com escopo nível-paciente — esta fase é só application layer: módulo de storage isolado (`src/lib/anexos/storage.ts`), duas server actions, uma **rota de download** (`/api/prontuario/anexos/[id]`) — rotas de API **não passam pelo middleware**, então a guarda (sessão + permissão + escopo) é toda dentro dela — e a seção de anexos na ficha e no atendimento.

**Tech Stack:** Next.js 16 App Router (server actions com `File` nativo, route handlers), Node `fs/promises`, TypeScript strict, Drizzle 0.45, Tailwind 4, UI própria.

**Spec:** `docs/superpowers/specs/2026-11-28-prontuario-design.md` (ler junto; **Fase 3** da spec §6). Risco aceito pela spec §8: filesystem quebra em deploy serverless — migração futura para Supabase Storage.

## Global Constraints

- **Ambiente desta máquina (ver `AGENTS.md`):** `D:` é FAT32 — `dev`/`build` usam `--webpack` (não remova). `DATABASE_URL` real: `postgresql://postgres:postgres@127.0.0.1:5432/vitalia_db`. O disco está instável (ruling da Fase 1) — se o dev server morrer com erro de I/O, reinicie; não é regressão.
- **Código e UI em pt-BR.**
- **Verificação:** cada task termina com `npm run typecheck` → `npm run lint` → verificação de comportamento. Lint: só os 2 erros pré-existentes são tolerados.
- **Nenhuma consulta sem escopo:** `rede_id` sempre; conteúdo de prontuário sempre via `podeVerProntuarioPaciente`.
- **Server actions:** padrão do repo (`autorizarAcao` → validação → escopo → `revalidatePath`).
- **UI:** `primary` (verde) só uma por tela; componentes de `src/components/ui/*`.
- **Limite de upload (spec §2):** 10 MB e MIME whitelist `application/pdf`, `image/jpeg`, `image/png`. O **default do Next para server actions é 1 MB** — o `next.config.ts` precisa de `experimental.serverActions.bodySizeLimit` (docs locais: `node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/serverActions.md`).
- **RLS:** nenhuma policy nova — `prontuario_anexos` já tem leitura/inserção/exclusão no 0005.
- **Next 16 difere do conhecimento de treino:** dúvida de API → `node_modules/next/dist/docs/`.

## Interfaces entre tasks (pre-flight)

- Task 1 → 4: `env` `ANEXOS_DIR` + `bodySizeLimit: "12mb"` (10 MB + overhead multipart, docs: "leave some room") ✓
- Task 2 → 4/5: `validarArquivo(arquivo: File): Promise<ValidacaoArquivo>`, `salvarArquivo(redeId, pacienteId, anexoId, extensao, buffer): Promise<string>`, `lerArquivo(caminho): Promise<Buffer | null>`, `removerArquivo(caminho): Promise<boolean>` ✓
- Task 3 → 4/5/6: types `AnexoProntuario`, `anexosDoPaciente(sessao, pacienteId)`, `anexoPorId(sessao, anexoId)`, `anexoRemovivel(anexo, sessaoId)` ✓
- Task 4 → 6: `enviarAnexo(estado, formData)` / `excluirAnexo(estado, formData)` (assinar EstadoAcao) ✓
- Task 5 → 6: rota `/api/prontuario/anexos/[id]` (GET) referenciada pelos itens da lista ✓

## File Structure

```
next.config.ts                          # +experimental.serverActions.bodySizeLimit (Task 1)
.env                                    # +ANEXOS_DIR (Task 1)
src/lib/anexos/storage.ts               # único ponto de acesso ao disco (Task 2)
src/lib/format.ts                       # +tamanhoArquivo() (Task 2)
src/lib/data/prontuario.ts              # +AnexoProntuario, +anexosDoPaciente, +anexoPorId, +anexoRemovivel (Task 3)
src/lib/actions/prontuario.ts           # +enviarAnexo, +excluirAnexo (Task 4)
src/app/api/prontuario/anexos/[id]/route.ts   # GET download com guarda própria (Task 5)
src/components/prontuario/
  enviar-anexo-dialog.tsx               # client: upload (Task 6)
  excluir-anexo-dialog.tsx              # client: remoção com confirmação (Task 6)
  secao-anexos.tsx                      # server: card de anexos (Task 6)
  secao-prontuario.tsx                  # +SecaoAnexos na ficha (Task 6)
src/app/(app)/atendimento/[consultaId]/page.tsx   # +anexos do atendimento (Task 6)
```

Responsibilities: `lib/anexos/storage.ts` é a **única** porta para o disco (validação MIME/tamanho, caminhos, leitura/escrita/remoção); `data/prontuario.ts` só banco; `actions/prontuario.ts` orquestra validação + escopo + storage + banco; componentes recebem dados prontos.

---

### Task 0: Ledger da fase

**Files:**
- Create: `.superpowers/sdd/2026-11-28-prontuario-fase-3/progress.md`

- [ ] **Step 1: Criar o ledger:**

```markdown
# SDD ledger — plan: docs/superpowers/plans/2026-11-28-prontuario-fase-3-anexos.md

Ambiente: NÃO é repositório Git — ledger manual (ruling da Fase 1). Gates por task:
npm run typecheck → npm run lint → navegação Playwright/SQL (spec §7).
```

**Checkpoint:** ledger criado.

---

### Task 1: Config — `ANEXOS_DIR` e `bodySizeLimit`

**Files:**
- Modify: `next.config.ts`
- Modify: `.env`

**Interfaces:**
- Consumes: nada.
- Produces (Task 4): uploads de até 10 MB passam pelo body limit das server actions; `ANEXOS_DIR` lido por `storage.ts`.

- [ ] **Step 1: `next.config.ts` inteiro:**

```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    agentUpgrade: "security",
    // Anexos do prontuário até 10 MB (spec §2) + folga para o overhead do
    // multipart/form-data. Default das server actions é 1 MB — ver docs
    // locais: node_modules/next/dist/docs/…/serverActions.md#bodysizelimit.
    serverActions: {
      bodySizeLimit: "12mb",
    },
  },
};

export default nextConfig;
```

- [ ] **Step 2: `.env`** — acrescentar no fim:

```bash
# Pasta local dos anexos do prontuário (Fase 3, filesystem — ver spec §8).
# Criada sob demanda pelo app; relativa ao diretório do projeto.
ANEXOS_DIR=./.anexos
```

- [ ] **Step 3: Verificar**

Run: `npm run typecheck`
Expected: PASS.

Reiniciar o dev server (`npm run dev`) — mudança em `next.config.ts` só vale após restart. Confirmar `http://localhost:3000/api/health` → `{"ok":true}`.

**Checkpoint:** config aplicada; anexos de 10 MB não vão bater no limite de 1 MB.

---

### Task 2: Módulo de storage `src/lib/anexos/storage.ts` + helper de formato

**Files:**
- Create: `src/lib/anexos/storage.ts`
- Modify: `src/lib/format.ts` (+`tamanhoArquivo` no fim)

**Interfaces:**
- Consumes: nada (só Node fs/path).
- Produces (Tasks 4-5):
  - `validarArquivo(arquivo: File): Promise<ValidacaoArquivo>` — `{ ok: true; buffer: Buffer; extensao: string } | { ok: false; erro: string }`
  - `salvarArquivo(redeId: string, pacienteId: string, anexoId: string, extensao: string, buffer: Buffer): Promise<string>` → caminho relativo
  - `lerArquivo(caminhoRelativo: string): Promise<Buffer | null>`
  - `removerArquivo(caminhoRelativo: string): Promise<boolean>`
  - `tamanhoArquivo(bytes: number): string` (em `format.ts`)

- [ ] **Step 1: Criar `src/lib/anexos/storage.ts`**

```ts
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const LIMITE_BYTES = 10 * 1024 * 1024; // 10 MB — spec §2

const MIMES_PERMITIDOS: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
};

/** Pasta base dos anexos (env com fallback para <projeto>/.anexos). */
function diretorioBase(): string {
  return process.env.ANEXOS_DIR ?? path.join(process.cwd(), ".anexos");
}

/**
 * Resolve o caminho absoluto de um caminho relativo gerado pelo app
 * (`<redeId>/<pacienteId>/<anexoId>.<ext>`) e garante que ele não escapa
 * da pasta base (defesa contra caminho vindo do banco adulterado).
 */
function caminhoAbsoluto(caminhoRelativo: string): string {
  const base = path.resolve(diretorioBase());
  const absoluto = path.resolve(base, caminhoRelativo);
  if (absoluto !== base && !absoluto.startsWith(base + path.sep)) {
    throw new Error("Caminho de anexo inválido.");
  }
  return absoluto;
}

export type ValidacaoArquivo =
  | { ok: true; buffer: Buffer; extensao: string }
  | { ok: false; erro: string };

/**
 * Whitelist de MIME + limite de 10 MB (spec §2). O MIME vem do navegador
 * (attribuído pela extensão do arquivo); a validação server-side é a
 * barreira única — o cliente só tem `accept` para orientar.
 */
export async function validarArquivo(arquivo: File): Promise<ValidacaoArquivo> {
  if (arquivo.size === 0) {
    return { ok: false, erro: "Selecione um arquivo para anexar." };
  }
  const extensao = MIMES_PERMITIDOS[arquivo.type];
  if (!extensao) {
    return { ok: false, erro: "Formato não permitido. Use PDF, JPG ou PNG." };
  }
  if (arquivo.size > LIMITE_BYTES) {
    return {
      ok: false,
      erro: "O arquivo passa de 10 MB. Reduza antes de anexar.",
    };
  }
  const buffer = Buffer.from(await arquivo.arrayBuffer());
  if (buffer.byteLength > LIMITE_BYTES) {
    return {
      ok: false,
      erro: "O arquivo passa de 10 MB. Reduza antes de anexar.",
    };
  }
  return { ok: true, buffer, extensao };
}

/** Grava o arquivo e devolve o caminho relativo a guardar no banco. */
export async function salvarArquivo(
  redeId: string,
  pacienteId: string,
  anexoId: string,
  extensao: string,
  buffer: Buffer,
): Promise<string> {
  const caminhoRelativo = `${redeId}/${pacienteId}/${anexoId}.${extensao}`;
  const destino = caminhoAbsoluto(caminhoRelativo);
  await mkdir(path.dirname(destino), { recursive: true });
  await writeFile(destino, buffer);
  return caminhoRelativo;
}

/** Null = arquivo sumiu do disco (não revela nada além disso ao chamador). */
export async function lerArquivo(
  caminhoRelativo: string,
): Promise<Buffer | null> {
  try {
    return await readFile(caminhoAbsoluto(caminhoRelativo));
  } catch {
    return null;
  }
}

/** False = não conseguiu remover (arquivo já ausente conta como removido). */
export async function removerArquivo(caminhoRelativo: string): Promise<boolean> {
  try {
    await unlink(caminhoAbsoluto(caminhoRelativo));
    return true;
  } catch (erro) {
    const codigo = (erro as NodeJS.ErrnoException).code;
    return codigo === "ENOENT";
  }
}
```

- [ ] **Step 2: `tamanhoArquivo` no fim de `src/lib/format.ts`**

```ts
/** Tamanho de arquivo legível (anexos do prontuário). */
export function tamanhoArquivo(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
```

- [ ] **Step 3: Verificar**

Run: `npm run typecheck && npm run lint`
Expected: PASS.

**Checkpoint:** storage isolado, com guarda de path traversal e validação única de MIME/tamanho.

---

### Task 3: Data layer — anexos

**Files:**
- Modify: `src/lib/data/prontuario.ts` (append)

**Interfaces:**
- Consumes: `prontuarioAnexos`, `prontuarioAnotacoes`, `usuariosPerfis`, `podeVerProntuarioPaciente`, `db`.
- Produces (Tasks 4-6): type `AnexoProntuario`, `anexosDoPaciente(sessao, pacienteId): Promise<AnexoProntuario[]>`, `anexoPorId(sessao, anexoId): Promise<AnexoProntuario | null>`, `anexoRemovivel(anexo, sessaoId): boolean`.

- [ ] **Step 1: Adicionar ao fim do arquivo**

```ts
export type AnexoProntuario = {
  id: string;
  pacienteId: string;
  anotacaoId: string | null;
  autorId: string;
  autorNome: string;
  nomeOriginal: string;
  mimeType: string;
  tamanhoBytes: number;
  caminho: string;
  criadoEm: Date;
  /** Janela de edição da anotação-mãe (null quando o anexo é avulso). */
  editavelAteAnotacao: Date | null;
};

const SELECAO_ANEXO = {
  id: prontuarioAnexos.id,
  pacienteId: prontuarioAnexos.pacienteId,
  anotacaoId: prontuarioAnexos.anotacaoId,
  autorId: prontuarioAnexos.autorId,
  autorNome: usuariosPerfis.nome,
  nomeOriginal: prontuarioAnexos.nomeOriginal,
  mimeType: prontuarioAnexos.mimeType,
  tamanhoBytes: prontuarioAnexos.tamanhoBytes,
  caminho: prontuarioAnexos.caminho,
  criadoEm: prontuarioAnexos.criadoEm,
  editavelAteAnotacao: prontuarioAnotacoes.editavelAte,
} as const;

function queryAnexos() {
  return db
    .select(SELECAO_ANEXO)
    .from(prontuarioAnexos)
    .innerJoin(usuariosPerfis, eq(usuariosPerfis.id, prontuarioAnexos.autorId))
    .leftJoin(
      prontuarioAnotacoes,
      eq(prontuarioAnotacoes.id, prontuarioAnexos.anotacaoId),
    );
}

export async function anexosDoPaciente(
  sessao: Sessao,
  pacienteId: string,
): Promise<AnexoProntuario[]> {
  if (!(await podeVerProntuarioPaciente(sessao, pacienteId))) return [];
  return queryAnexos()
    .where(
      and(
        eq(prontuarioAnexos.pacienteId, pacienteId),
        eq(prontuarioAnexos.redeId, sessao.redeId),
      ),
    )
    .orderBy(desc(prontuarioAnexos.criadoEm));
}

/** Anexo único com escopo resolvido — usado pela rota de download e pela exclusão. */
export async function anexoPorId(
  sessao: Sessao,
  anexoId: string,
): Promise<AnexoProntuario | null> {
  const [linha] = await queryAnexos()
    .where(
      and(
        eq(prontuarioAnexos.id, anexoId),
        eq(prontuarioAnexos.redeId, sessao.redeId),
      ),
    )
    .limit(1);
  if (!linha) return null;
  if (!(await podeVerProntuarioPaciente(sessao, linha.pacienteId))) return null;
  return linha;
}

/**
 * Regra de remoção (spec §5.4): só o autor; anexo avulso removível por 24h
 * desde o `criado_em`; anexo vinculado enquanto a anotação-mãe for editável.
 * Helper fora do componente — `Date.now()` no render viola pureza (ruling Fase 1).
 */
export function anexoRemovivel(
  anexo:
    | {
        autorId: string;
        anotacaoId: string | null;
        criadoEm: Date;
        editavelAteAnotacao: Date | null;
      }
    | null
    | undefined,
  sessaoId: string,
): boolean {
  if (!anexo || anexo.autorId !== sessaoId) return false;
  const limite = anexo.anotacaoId
    ? anexo.editavelAteAnotacao
    : new Date(anexo.criadoEm.getTime() + JANELA_EDICAO_MS);
  return Boolean(limite && limite.getTime() > Date.now());
}
```

- [ ] **Step 2: Constante `JANELA_EDICAO_MS`** — o módulo de actions tem a sua, mas `data/prontuario.ts` não pode importar de `"use server"`. Adicionar no topo de `data/prontuario.ts` (junto das outras constantes/types):

```ts
const JANELA_EDICAO_MS = 24 * 60 * 60 * 1000; // 24 horas — spec §2/§5.4
```

- [ ] **Step 3: Verificar**

Run: `npm run typecheck`
Expected: PASS.

**Checkpoint:** leitura de anexos com escopo e regra de remoção centralizadas.

---

### Task 4: Actions `enviarAnexo` e `excluirAnexo`

**Files:**
- Modify: `src/lib/actions/prontuario.ts`

**Interfaces:**
- Consumes: `autorizarAcao("prontuario.anexar")` (ação já na matriz, Fase 1), `validarArquivo/salvarArquivo/removerArquivo` (Task 2), `anexoPorId/anexoRemovivel` (Task 3), `podeVerProntuarioPaciente`.
- Produces (Task 6): `enviarAnexo(estado: EstadoAcao, formData: FormData)` — campos `pacienteId`, `anotacaoId?`, `arquivo` (File); `excluirAnexo(estado: EstadoAcao, formData: FormData)` — campo `anexoId`.

- [ ] **Step 1: Imports novos** no topo do arquivo:

```ts
import { randomUUID } from "node:crypto";

import { db } from "@/db";
import {
  agendamentos,
  pacientes,
  prontuarioAnexos,
  prontuarioAnotacaoVersoes,
  prontuarioAnotacoes,
} from "@/db/schema";
import { anexoPorId, anexoRemovivel } from "@/lib/data/prontuario";
import {
  removerArquivo,
  salvarArquivo,
  validarArquivo,
} from "@/lib/anexos/storage";
```

- [ ] **Step 2: Adicionar as duas actions no fim do arquivo**

```ts
/**
 * Anexa um documento ao prontuário (spec §2, §5.4). Vinculado à anotação
 * (tela de atendimento) ou avulso na ficha. Ruling: a unidade do registro é
 * a da anotação (vinculado) ou a do paciente (avulso) — nunca nula, alinhada
 * ao escopo nível-paciente do 0005.
 */
export async function enviarAnexo(
  _estado: EstadoAcao,
  formData: FormData,
): Promise<EstadoAcao> {
  const autorizacao = await autorizarAcao("prontuario.anexar");
  if (!autorizacao.ok) return erro(autorizacao.erro);
  const sessao = autorizacao.sessao;

  const pacienteId = campo(formData, "pacienteId");
  const anotacaoId = campo(formData, "anotacaoId") || null;
  const arquivo = formData.get("arquivo");

  if (!pacienteId) return erro("Paciente não identificado.");
  if (!(arquivo instanceof File)) {
    return erro("Selecione um arquivo para anexar.");
  }
  if (!(await podeVerProntuarioPaciente(sessao, pacienteId))) {
    return erro("Este paciente não está no seu escopo.");
  }

  let unidadeId: string;
  let consultaIdDaAnotacao: string | null = null;

  if (anotacaoId) {
    const [anotacao] = await db
      .select({
        id: prontuarioAnotacoes.id,
        consultaId: prontuarioAnotacoes.consultaId,
        pacienteId: prontuarioAnotacoes.pacienteId,
        unidadeId: prontuarioAnotacoes.unidadeId,
      })
      .from(prontuarioAnotacoes)
      .where(
        and(
          eq(prontuarioAnotacoes.id, anotacaoId),
          eq(prontuarioAnotacoes.redeId, sessao.redeId),
        ),
      )
      .limit(1);
    if (!anotacao || anotacao.pacienteId !== pacienteId) {
      return erro("A anotação informada não pertence a este paciente.");
    }
    unidadeId = anotacao.unidadeId;
    consultaIdDaAnotacao = anotacao.consultaId;
  } else {
    const [paciente] = await db
      .select({ id: pacientes.id, unidadeId: pacientes.unidadeId })
      .from(pacientes)
      .where(
        and(eq(pacientes.id, pacienteId), eq(pacientes.redeId, sessao.redeId)),
      )
      .limit(1);
    if (!paciente) return erro("Paciente não encontrado.");
    unidadeId = paciente.unidadeId;
  }

  const validacao = await validarArquivo(arquivo);
  if (!validacao.ok) return erro(validacao.erro);

  const anexoId = randomUUID();
  const caminho = await salvarArquivo(
    sessao.redeId,
    pacienteId,
    anexoId,
    validacao.extensao,
    validacao.buffer,
  );

  await db.insert(prontuarioAnexos).values({
    id: anexoId,
    redeId: sessao.redeId,
    unidadeId,
    pacienteId,
    anotacaoId,
    autorId: sessao.id,
    nomeOriginal: arquivo.name,
    mimeType: arquivo.type,
    tamanhoBytes: validacao.buffer.byteLength,
    caminho,
  });

  revalidar(pacienteId, consultaIdDaAnotacao);
  return ok("Documento anexado ao prontuário.");
}

/**
 * Remove um anexo (arquivo do disco + linha no banco) dentro da janela —
 * spec §5.4. Sem transação com o fs: o arquivo sai primeiro; se o banco
 * falhar, sobra arquivo órfão no disco (inofensivo) e nunca uma linha
 * apontando para arquivo inexistente.
 */
export async function excluirAnexo(
  _estado: EstadoAcao,
  formData: FormData,
): Promise<EstadoAcao> {
  const autorizacao = await autorizarAcao("prontuario.anexar");
  if (!autorizacao.ok) return erro(autorizacao.erro);
  const sessao = autorizacao.sessao;

  const anexoId = campo(formData, "anexoId");
  if (!anexoId) return erro("Anexo não identificado.");

  const anexo = await anexoPorId(sessao, anexoId);
  if (!anexo) return erro("Anexo não encontrado.");
  if (!anexoRemovivel(anexo, sessao.id)) {
    return erro(
      "A janela de exclusão fechou: anexos avulsos podem ser removidos por 24 horas e os vinculados, enquanto a anotação for editável.",
    );
  }

  const removido = await removerArquivo(anexo.caminho);
  if (!removido) {
    return erro(
      "Não foi possível remover o arquivo do disco. Tente novamente.",
    );
  }

  await db
    .delete(prontuarioAnexos)
    .where(
      and(
        eq(prontuarioAnexos.id, anexoId),
        eq(prontuarioAnexos.redeId, sessao.redeId),
      ),
    );

  revalidar(anexo.pacienteId, null);
  return ok("Anexo removido do prontuário.");
}
```

- [ ] **Step 3: Verificar**

Run: `npm run typecheck`
Expected: PASS.

**Checkpoint:** escritas de anexo com escopo duplo (perfil + paciente) e regra de janela única.

---

### Task 5: Rota de download com guarda própria

**Files:**
- Create: `src/app/api/prontuario/anexos/[id]/route.ts`

**Interfaces:**
- Consumes: `getSessao` (`@/lib/auth/server`), `can` (`@/lib/permissions`), `anexoPorId` (Task 3), `lerArquivo` (Task 2).
- Produces (Task 6): `GET /api/prontuario/anexos/<anexoId>` → o arquivo inline (PDF/JPG/PNG) para quem tem `prontuario.ver` + escopo; **404 uniforme** para todo o resto.

- [ ] **Step 1: Criar o route handler**

```ts
import { getSessao } from "@/lib/auth/server";
import { anexoPorId } from "@/lib/data/prontuario";
import { lerArquivo } from "@/lib/anexos/storage";
import { can } from "@/lib/permissions";

export const dynamic = "force-dynamic";

/**
 * Download de anexo. Rotas de API NÃO passam pelo middleware (matcher exclui
 * /api) — a guarda é toda aqui: sessão + permissão + escopo (anexoPorId já
 * aplica podeVerProntuarioPaciente). Toda falha responde 404 para não
 * revelar a existência do anexo (LGPD).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const sessao = await getSessao();
  if (!sessao || !can(sessao, "prontuario.ver")) {
    return new Response(null, { status: 404 });
  }

  const { id } = await params;
  const anexo = await anexoPorId(sessao, id);
  if (!anexo) return new Response(null, { status: 404 });

  const buffer = await lerArquivo(anexo.caminho);
  if (!buffer) return new Response(null, { status: 404 });

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": anexo.mimeType,
      "Content-Length": String(buffer.byteLength),
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(anexo.nomeOriginal)}`,
      "Cache-Control": "no-store",
    },
  });
}
```

(`new Uint8Array(buffer)` normaliza o `Buffer` para um `BodyInit` aceito pelo TS strict.)

- [ ] **Step 2: Verificar**

Run: `npm run typecheck`
Expected: PASS.

**Checkpoint:** download com guarda completa dentro do handler (middleware não cobre `/api`).

---

### Task 6: UI — seção de anexos na ficha e no atendimento

**Files:**
- Create: `src/components/prontuario/enviar-anexo-dialog.tsx`
- Create: `src/components/prontuario/excluir-anexo-dialog.tsx`
- Create: `src/components/prontuario/secao-anexos.tsx`
- Modify: `src/components/prontuario/secao-prontuario.tsx`
- Modify: `src/app/(app)/atendimento/[consultaId]/page.tsx`

**Interfaces:**
- Consumes: `anexosDoPaciente`, `AnexoProntuario`, `anexoRemovivel` (Task 3); `enviarAnexo`/`excluirAnexo` (Task 4); rota de download (Task 5); `tamanhoArquivo` (Task 2); `FormDialog/Field/Input/Button/Badge/Card/EstadoVazio`.
- Produces: `SecaoAnexos({ sessao, pacienteId, anotacaoId?, rotulo? })` — card server component; `EnviarAnexoDialog({ pacienteId, anotacaoId?, rotuloBotao? })`.

- [ ] **Step 1: Criar `src/components/prontuario/enviar-anexo-dialog.tsx`**

```tsx
"use client";

import { enviarAnexo } from "@/lib/actions/prontuario";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field, Input } from "@/components/ui/form";

type Props = {
  pacienteId: string;
  /** Presente = anexo do atendimento, vinculado à anotação. */
  anotacaoId?: string | null;
  rotuloBotao?: string;
};

export function EnviarAnexoDialog({
  pacienteId,
  anotacaoId = null,
  rotuloBotao = "Anexar documento",
}: Props) {
  return (
    <FormDialog
      acao={enviarAnexo}
      rotuloBotao={rotuloBotao}
      titulo="Anexar documento"
      descricao="PDF, JPG ou PNG até 10 MB. O arquivo entra no prontuário do paciente."
      rotuloSubmit="Anexar"
    >
      <input type="hidden" name="pacienteId" value={pacienteId} />
      {anotacaoId ? (
        <input type="hidden" name="anotacaoId" value={anotacaoId} />
      ) : null}

      <Field
        label="Arquivo"
        htmlFor="arquivo"
        ajuda="Formatos aceitos: PDF, JPG e PNG (até 10 MB)."
      >
        <Input
          id="arquivo"
          name="arquivo"
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          required
        />
      </Field>
    </FormDialog>
  );
}
```

- [ ] **Step 2: Criar `src/components/prontuario/excluir-anexo-dialog.tsx`**

```tsx
"use client";

import { excluirAnexo } from "@/lib/actions/prontuario";
import { FormDialog } from "@/components/ui/form-dialog";

type Props = {
  anexoId: string;
  nomeOriginal: string;
};

/** Remoção do anexo pelo autor, dentro da janela — spec §5.4. */
export function ExcluirAnexoDialog({ anexoId, nomeOriginal }: Props) {
  return (
    <FormDialog
      acao={excluirAnexo}
      rotuloBotao="Remover"
      variant="ghost"
      titulo="Remover anexo"
      descricao={`O arquivo "${nomeOriginal}" sai do prontuário e do disco. Esta ação não tem desfazer.`}
      rotuloSubmit="Remover"
    >
      <input type="hidden" name="anexoId" value={anexoId} />
    </FormDialog>
  );
}
```

- [ ] **Step 3: Criar `src/components/prontuario/secao-anexos.tsx`**

```tsx
import { FileText } from "lucide-react";

import { ExcluirAnexoDialog } from "@/components/prontuario/excluir-anexo-dialog";
import { EnviarAnexoDialog } from "@/components/prontuario/enviar-anexo-dialog";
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
import { anexosDoPaciente, anexoRemovivel } from "@/lib/data/prontuario";
import { dataCurta, horaCurta, tamanhoArquivo } from "@/lib/format";
import { can } from "@/lib/permissions";

type Props = {
  sessao: Sessao;
  pacienteId: string;
  /** Presente = apenas anexos vinculados a esta anotação (tela de atendimento). */
  anotacaoId?: string | null;
  rotulo?: string;
};

/** Card de anexos — spec §5.1 (atendimento) e §5.2 (ficha). */
export async function SecaoAnexos({
  sessao,
  pacienteId,
  anotacaoId = null,
  rotulo = "Anexos",
}: Props) {
  const todos = await anexosDoPaciente(sessao, pacienteId);
  const anexos = anotacaoId
    ? todos.filter((anexo) => anexo.anotacaoId === anotacaoId)
    : todos;
  const podeAnexar = can(sessao, "prontuario.anexar");

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>{rotulo}</CardTitle>
          <CardDescription>
            Documentos do paciente — PDF, JPG ou PNG até 10 MB.
          </CardDescription>
        </div>
        {podeAnexar ? (
          <EnviarAnexoDialog pacienteId={pacienteId} anotacaoId={anotacaoId} />
        ) : null}
      </CardHeader>
      <CardContent className="px-0 pb-0">
        {anexos.length === 0 ? (
          <EstadoVazio
            titulo="Nenhum anexo"
            descricao="Exames, laudos e documentos digitalizados aparecem aqui."
          />
        ) : (
          <ul className="flex flex-col">
            {anexos.map((anexo) => (
              <li
                key={anexo.id}
                className="flex items-center gap-4 border-b border-divider px-6 py-4 last:border-b-0"
              >
                <FileText className="size-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {anexo.nomeOriginal}
                  </p>
                  <p className="text-[13px] text-muted-foreground">
                    {tamanhoArquivo(anexo.tamanhoBytes)} ·{" "}
                    {dataCurta(anexo.criadoEm)} {horaCurta(anexo.criadoEm)} ·{" "}
                    {anexo.autorNome}
                  </p>
                </div>
                <Button asChild variant="ghost" size="sm">
                  <a
                    href={`/api/prontuario/anexos/${anexo.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Abrir
                  </a>
                </Button>
                {anexoRemovivel(anexo, sessao.id) ? (
                  <ExcluirAnexoDialog
                    anexoId={anexo.id}
                    nomeOriginal={anexo.nomeOriginal}
                  />
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 4: Ficha do paciente** — em `secao-prontuario.tsx`, importar `SecaoAnexos` e renderizar após o Card de anotações (mostra todos os anexos do paciente — vinculados e avulsos):

```tsx
      <SecaoAnexos sessao={sessao} pacienteId={pacienteId} />
```

- [ ] **Step 5: Tela de atendimento** — em `src/app/(app)/atendimento/[consultaId]/page.tsx`, após o `FichaClinicaCard` (Fase 2), anexos do atendimento:

(a) imports:

```tsx
import { Paperclip } from "lucide-react";
import { SecaoAnexos } from "@/components/prontuario/secao-anexos";
```

(b) bloco condicional (ruling: anexos do atendimento nascem **vinculados à anotação** — antes dela não há onde pendurar; o aviso orienta o médico):

```tsx
      {anotacao ? (
        <SecaoAnexos
          sessao={sessao}
          pacienteId={consulta.pacienteId}
          anotacaoId={anotacao.id}
          rotulo="Anexos do atendimento"
        />
      ) : (
        <Card>
          <CardContent className="flex items-center gap-3 py-6">
            <Paperclip className="size-5 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Salve a anotação do atendimento para anexar documentos a ele.
            </p>
          </CardContent>
        </Card>
      )}
```

- [ ] **Step 6: Verificar**

Run: `npm run typecheck && npm run lint`
Expected: PASS (lint: só os 2 pré-existentes).

Navegação (Playwright MCP):
1. Médico → ficha de paciente com consulta dele → **Anexar documento** → escolher uma imagem PNG pequena (criar antes, ex.: `node -e "require('fs').writeFileSync(process.env.TEMP+'/teste-anexo.png', Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c626001000000ffff03000006050557abd4', 'hex'))"` no Windows) → salvar → item na lista com nome/tamanho/data/autor.
2. **Abrir** → nova aba mostra a imagem (`/api/prontuario/anexos/<id>`).
3. **Remover** → confirmar → item some; conferir no disco: `Get-ChildItem -Recurse .anexos` (PowerShell) → arquivo gone.
4. Atendimento → salvar anotação → **Anexos do atendimento** aparece → anexar → listado; conferir no banco `select nome_original, anotacao_id from prontuario_anexos order by criado_em desc limit 1` → `anotacao_id` preenchido.
5. Rejeições: arquivo `.txt` renomeado para `.pdf` mas com MIME text/plain → erro "Formato não permitido"; arquivo > 10 MB (criar com `node -e "require('fs').writeFileSync(process.env.TEMP+'/grande.pdf', Buffer.alloc(11*1024*1024))"` — o navegador pode atribuir `application/pdf` pela extensão) → erro "O arquivo passa de 10 MB".
6. Gestor (Marta) → vê a lista, **sem** Anexar/Remover.
7. Recepção (Ana) → sem seção; URL `/api/prontuario/anexos/<id>` direto no navegador (logada como Ana) → **404**.
8. Escopo: médico sem consulta no paciente → sem seção (e download 404).

**Checkpoint:** upload/download/exclusão com escopo, whitelist e janela; rotas de API protegidas por guarda própria.

---

### Task 7: Verificação final da fase (spec §7 estendido)

- [ ] **Step 1: Suite navegacional completa:**

1. Médico: anexar avulso na ficha → abrir → remover dentro da janela (regressão das etapas da Task 6).
2. Médico: anexar vinculado no atendimento → removível enquanto a anotação é editável.
3. Janela fechada via SQL (`update prontuario_anotacoes set editavel_ate = now() - interval '1 hour' where id = '<id>'`) → botão Remover some do anexo vinculado (UI), e a chamada direta da action é barrada (mensagem "A janela de exclusão fechou…").
4. Anexo avulso com `criado_em` > 24h via SQL → Remover some.
5. Gestor/Admin: leitura completa, sem escrita.
6. Recepção: sem seção; download 404.
7. SQL de integridade: todo `caminho` começa com `<redeId>/<pacienteId>/` (`select count(*) from prontuario_anexos where caminho not like rede_id || '/%' || ...` — conferir amostra `select rede_id, paciente_id, caminho from prontuario_anexos limit 5`).

- [ ] **Step 2: Gates finais**

Run: `npm run typecheck && npm run lint`
Expected: PASS / só os 2 pré-existentes.

- [ ] **Step 3: Registrar no ledger** — `Task N: complete (tests: … → …)` por task + rulings (unidade do anexo, ordem fs→banco na exclusão, 404 uniforme).

**Checkpoint:** Fase 3 completa — spec §2 (anexos), §5.1, §5.2 e §5.4 entregues.
