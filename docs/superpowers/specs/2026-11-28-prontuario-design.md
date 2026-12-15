# Design: Módulo de Prontuário do Paciente

**Data:** 2026-11-28
**Status:** Aprovado em brainstorming (abordagem A — tabelas dedicadas normalizadas)
**Repo:** Vitalia Care scaffold (Next.js 16 App Router + Drizzle + Postgres local)

## 1. Objetivo

Registrar o atendimento clínico do paciente: anotações por consulta, ficha clínica
resumida (alergias, condições crônicas, medicações contínuas), receitas/atestados
gerados pelo app e anexos de documentos. O prontuário completa a ficha do paciente,
que hoje só mostra histórico de consultas (datas/comparecimento) sem conteúdo clínico.

## 2. Requisitos (decididos em brainstorming)

| Decisão | Escolha |
|---|---|
| Conteúdo | Anotação por consulta + ficha clínica resumida + receitas/atestados + anexos |
| Escrita | Anotação editável por 24h pelo autor; cada gravação renova a janela e cria snapshot da versão anterior |
| Após travar | Correção = nova anotação vinculada à mesma consulta |
| Acesso | Médico: escreve nas próprias consultas e lê prontuários dos pacientes que atendeu. Gestor: lê da unidade. Admin da rede: lê da rede. Recepção: sem acesso |
| Anexos | Filesystem local (`ANEXOS_DIR`) + metadados no Postgres; limite 10 MB; MIME whitelist (PDF/JPEG/PNG) |
| Receitas/atestados | Gerados no app (form estruturado) + página imprimível via CSS; sem assinatura digital nesta fase |
| Fluxo de registro | Tela de atendimento (via "Iniciar atendimento") **e** anotação avulsa na ficha do paciente |

## 3. Dados

Novas migrations: `supabase/migrations/0004_prontuario.sql` (tabelas + colunas) e
`0005_prontuario_rls.sql` (policies, padrão do 0002). `src/db/schema.ts` espelha o SQL.

### 3.1 Tabelas novas

```sql
prontuario_anotacoes (
  id uuid pk default gen_random_uuid(),
  rede_id uuid not null -> redes,
  unidade_id uuid not null -> unidades,
  paciente_id uuid not null -> pacientes,
  consulta_id uuid null -> agendamentos,        -- nulo = anotação avulsa
  autor_id uuid not null -> usuarios_perfis,
  queixa text not null default '',
  observacao text not null default '',
  conduta text not null default '',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  editavel_ate timestamptz not null default now() + interval '24 hours',
  -- constraint de app: ao menos um de queixa/observacao/conduta preenchido
)

prontuario_anotacao_versoes (
  id uuid pk default gen_random_uuid(),
  anotacao_id uuid not null -> prontuario_anotacoes on delete cascade,
  versao integer not null,                       -- 1, 2, 3… unique por anotação
  queixa text not null, observacao text not null, conduta text not null,
  autor_id uuid not null -> usuarios_perfis,
  criado_em timestamptz not null default now(),
  unique (anotacao_id, versao)
)

prontuario_documentos (                          -- append-only: sem update/delete
  id uuid pk default gen_random_uuid(),
  rede_id uuid not null -> redes,
  unidade_id uuid not null -> unidades,
  paciente_id uuid not null -> pacientes,
  consulta_id uuid null -> agendamentos,
  autor_id uuid not null -> usuarios_perfis,
  tipo tipo_documento not null,                  -- enum ('receita','atestado')
  conteudo jsonb not null,
  -- receita: { itens: [{ medicamento, posologia, instrucoes }] }
  -- atestado: { inicio: 'YYYY-MM-DD', dias: int, cid: text|null }
  criado_em timestamptz not null default now()
)

prontuario_anexos (
  id uuid pk default gen_random_uuid(),
  rede_id uuid not null -> redes,
  unidade_id uuid not null -> unidades,
  paciente_id uuid not null -> pacientes,
  anotacao_id uuid null -> prontuario_anotacoes, -- nulo = avulso na ficha
  autor_id uuid not null -> usuarios_perfis,
  nome_original text not null,
  mime_type text not null,
  tamanho_bytes integer not null,
  caminho text not null,                         -- relativo sob ANEXOS_DIR
  criado_em timestamptz not null default now()
)
```

### 3.2 Colunas novas em `pacientes`

```sql
alergias text[] not null default '{}',
condicoes_cronicas text[] not null default '{}',
medicacoes_continuas text[] not null default '{}'
```

### 3.3 RLS (0005, aplicada só no Supabase)

Mesmas helpers do `0002_rls.sql` (`rede_atual()`, `unidade_atual()`, `perfil_atual()`,
`profissional_atual()`):

- Leitura (`select`): `admin_rede` → rede inteira; `gestor_unidade` → própria unidade;
  `medico` → registros de consultas em que `profissional_id = profissional_atual()`
  (anotações) + pacientes que atendeu (anexos/documentos herdam o escopo do paciente).
- Escrita (`insert`/`update`): só `medico`; `update` em anotações restrito a
  `autor_id = usuario_atual()` e `now() < editavel_ate`.
- `delete`: policy só para `prontuario_anexos` (`autor_id = usuario_atual()` e
  `now() < criado_em + interval '24 hours'` para anexo avulso, ou `editavel_ate`
  aberto na anotação vinculada); anotações e documentos ficam sem policy de delete.

## 4. Permissões

Novas ações na `MATRIZ_PERMISSOES` (`src/lib/permissions.ts`):

| Ação | Perfis |
|---|---|
| `prontuario.ver` | admin_rede, gestor_unidade, medico |
| `prontuario.anotar` | medico |
| `prontuario.ficha_editar` | medico |
| `prontuario.anexar` | medico |
| `prontuario.documentar` | medico |

- Novas entradas em `ROTAS_PROTEGIDAS`: `/atendimento` e `/prontuario/documentos`
  (ambas `prontuario.ver`; as actions re-checam a ação específica).
- Sem item novo no menu lateral: o acesso é pela ficha do paciente e pelo botão
  "Iniciar atendimento".
- `pacientes.ver_historico` permanece como está (card antigo de histórico).

### 4.1 Escopo de leitura (data layer, `src/lib/data/prontuario.ts`)

- `medico`: pacientes com consulta onde `agendamentos.profissional_id = sessao.profissionalId`
  (qualquer status) — helper `pacientesDoProfissional(sessao)`.
- `gestor_unidade`: pacientes da própria unidade.
- `admin_rede`: pacientes da rede.
- Toda query de prontuário re-filtra por esse escopo + `rede_id`.

## 5. Telas e fluxos

### 5.1 Tela de atendimento `/atendimento/[consultaId]`

- `exigirPermissao("prontuario.anotar")` + consulta pertence ao `profissional_id`
  da sessão; status **cancelado** ou **faltou** → `notFound()`. Status
  `agendado`, `confirmado` e `atendido` abrem a tela (o `atendido` precisa
  permanecer acessível para edição dentro da janela de 24h — regra literal
  anterior era contraditória com o salvamento, corrigido no review da Fase 1).
- "Iniciar atendimento" (agenda/início) passa de server action para **link** para cá;
  o card "Próximo paciente" do início só aponta para consulta `agendado`/`confirmado`.
- A consulta vira `atendido` **no primeiro salvamento da anotação** (não na abertura).
- Estrutura: dados da consulta → form de anotação (queixa/observação/conduta) →
  ficha clínica do paciente (leitura; "Editar" se `prontuario.ficha_editar`) →
  receitas/atestados (Fase 4) → anexos (Fase 3).
- Se a consulta já tem anotação: mostra a existente, editável se
  `agora < editavel_ate` e `autor_id = sessao.id`.

### 5.2 Ficha do paciente — seção "Prontuário" (gated por `prontuario.ver`)

- Ficha clínica resumida: alergias/condições/medicações; médico edita via dialog
  (adicionar/remover itens de lista).
- Anotações em ordem cronológica desc: autor, data/hora, conteúdo; versões anteriores
  expansíveis (auditoria); autor vê "Editar" dentro da janela de 24h.
- Botão "Nova anotação avulsa" (dialog; `consulta_id = null`) — só médico.
- Documentos (Fase 4) e anexos (Fase 3) entram nesta seção nas respectivas fases.

### 5.3 Documento imprimível `/prontuario/documentos/[id]` (Fase 4)

- Visualiza receita/atestado + botão "Imprimir" (`@media print`; cabeçalho com
  nome da clínica/unidade, rodapé com autor e data). Acesso: `prontuario.ver` + escopo.

### 5.4 Server actions (`src/lib/actions/prontuario.ts`)

`salvarAnotacao`, `editarAnotacao`, `salvarFichaClinica`, `enviarAnexo`,
`excluirAnexo`, `gerarReceita`, `gerarAtestado` — padrão do projeto:
`autorizarAcao(acao)` → validação → checagem de escopo na query → `revalidatePath`.

`excluirAnexo`: só o autor do anexo; anexo avulso removível por 24h desde o seu
`criado_em`; anexo vinculado a anotação, enquanto o `editavel_ate` da anotação
estiver aberto. Remove arquivo do disco + linha do banco.

## 6. Fases de entrega

| Fase | Escopo |
|---|---|
| 1 | Migrations 0004/0005, `schema.ts`, permissões, escopo do médico, tela de atendimento, anotações + versões + avulsa, seção Prontuário na ficha (só anotações; ficha clínica chega na Fase 2) |
| 2 | Ficha clínica (colunas em `pacientes` + edição por médico) |
| 3 | Anexos (`ANEXOS_DIR`, upload/download, MIME/10 MB, exclusão na janela) |
| 4 | Receitas/atestados (form → jsonb → página imprimível) |

## 7. Verificação

Sem test runner no projeto. Por fase: `npm run typecheck` → `npm run lint` →
navegação com Playwright (MCP):

1. Médico (Dr. Rafael): iniciar atendimento → salvar anotação → consulta vira
   `atendido` → editar dentro da janela → versão anterior aparece na auditoria.
2. Janela expirada (ajuste de `editavel_ate` via SQL): botão Editar some.
3. Gestor (Marta): lê prontuário da unidade, sem botões de escrita.
4. Admin (Carlos): lê de todas as unidades.
5. Recepção (Ana): sem seção Prontuário; rota bloqueada → `/sem-acesso`.
6. Médico não vê pacientes de outro profissional (escopo).

## 8. Riscos e notas

- **Anexos em filesystem**: quebra em deploy serverless e precisará migrar para o
  Supabase Storage (ou bytea) na fase Supabase — movimentação de arquivos será
  trabalho extra. Aceito conscientemente (decisão do usuário).
- **24h renovando a janela**: definido como "24h desde a última gravação"; se quiser
  janela fixa desde a criação, trocar a atualização de `editavel_ate` na action.
- **Paciente com consultas em várias unidades do médico**: visível se tiver ≥1
  consulta com o profissional; anotação avulsa grava na unidade da consulta ou, se
  avulsa sem consulta, na unidade ativa da sessão.
- `motivo` de `agendamentos` continua como está; a anotação clínica é o registro
  formal, o motivo permanece campo operacional da recepção.
