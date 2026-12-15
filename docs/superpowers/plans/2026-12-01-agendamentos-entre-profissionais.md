# Teste E2E — Agendamentos entre profissionais — Plano de Teste

> **For agentic workers:** REQUIRED SUB-SKILL: executing-plans (inline, padrão da sessão).
> Steps com checkbox. Este é um plano de TESTE (navegação + SQL) com um fix mínimo de
> segurança (Task 7) que sai dele.

**Goal:** Provar, de ponta a ponta, o comportamento de agendamentos QUANDO HÁ MAIS DE UM
PROFISSIONAL envolvido: paralelo entre profissionais, duplo agendamento, isolamento
`agenda_propria` (agenda e ficha), permissão do médico, cross-unidade e confirmação/cancelamento
pela recepção — com achados de segurança corrigidos ou registrados.

**Architecture:** Execução navegada (Playwright) no tenant **Vitalia** (3 unidades, 4 profissionais
em Jardim Paulista) + verificação SQL a cada passo (verdade absoluta). O médico de teste é
**Heitor E2E Médico** (usuário real com senha própria); a recepção de teste é **Ana** (demo,
`MODO_DEMO=1`); o admin é **Carlos**. Um fix de escopo em `mudarStatus` é aplicado ao final
(auditoria mostrou `admin_rede` atualizando agendamento por ID sem filtro de `rede_id`).

**Tech Stack:** Next.js 16 (server actions), Playwright MCP, PostgreSQL via `db-check.cjs`.

**Spec:** Pedido do parceiro em chat (2026-12-01): "plano para rodar um teste de agendamentos
entre profissionais". Sem arquivo de spec (bounded) — decisões registradas no ledger.

## Comportamentos de código já mapeados (o que o teste valida)

| # | Comportamento (código) | Onde | Expectativa no teste |
|---|---|---|---|
| 1 | `agenda.criar` vale para admin_rede/gestor/recepção — **médico NÃO agenda** | `permissions.ts:64` | Botão ausente na UI do médico |
| 2 | `criarAgendamento` **não valida conflito** de horário | `agendamentos.ts:17-72` | Duplo agendamento é aceito → **achado P1-7** |
| 3 | Médico vê a própria agenda **em qualquer unidade** (`filtroUnidade` → `undefined`) | `escopo.ts:32-34` | Fixture SQL cross-unidade → médico vê nas duas |
| 4 | `consultasDoPaciente` filtra pelo profissional da sessão | `pacientes.ts:152-153` | Ficha do paciente: médico vê SÓ as consultas dele |
| 5 | `mudarStatus`: `admin_rede` atualiza por ID **sem `rede_id`** | `agendamentos.ts:86-96` | **Achado P1-8 → fix na Task 7** |
| 6 | Menu "Mais ações" (confirmar/cancelar) depende da hidratação do shell | `lista-consultas.tsx:86-123` | P0-2 pode matar o menu → registrar evidência (não é regressão nova) |

## Dados de teste (estado atual conferido por SQL)

- **Rede vitalia** · Unidade **Jardim Paulista (JP)**: profissionais **Dr. Rafael Moraes**
  (Clínico geral), **Dra. Helena Prado** (Pediatria), **Dr. Vinícius Araújo** (Cardiologia),
  **Heitor E2E Médico** (Clínico geral). Unidades extras: **Santo André** (Dr. Thiago
  Bittencourt/Ortopedia), **Vila Nova** (Dra. Camila Ferraz).
- Pacientes JP: **Enzo E2E Silva** (tem consulta `atendido` com Rafael Moraes do teste de
  produção), Fernanda Lima Barbosa, Beatriz Rocha Toledo, Aparecida Souza Meireles.
- Usuários: **Ana** (recepção JP, senha `clinica123` em MODO_DEMO), **Carlos** (admin_rede,
  senha `NovaSenha77`), **Heitor E2E Médico** (médico, senha `SenhaForte123` — confirmar no
  setup; se falhar, gerar link pelo Carlos e redefinir).

## Global Constraints

- pt-BR; nenhuma consulta sem escopo (`rede_id` + unidade/profissional).
- Gates: `npm run typecheck` → `npm run lint` (só 1 pré-existente: `sidebar.tsx:51`).
- Ledger manual (sem Git): `.superpowers/sdd/2026-12-01-agenda-profissionais/progress.md`.
- SQL via: `node "C:\Users\Windows\AppData\Local\Temp\opencode\db-check.cjs" "<sql>"`.
- Playwright: refs ficam stale após revalidate — sempre snapshot fresco; regex de refs usa
  `.*?\[ref=` (atributos `[active]` no meio); asserts de HORA na UI evitados (fuso) — hora
  certa é no SQL (`iniciaEm`).
- Verde `#0E7C66` = única ação primária por tela (não alterar).

## File Structure

```
.superpowers/sdd/2026-12-01-agenda-profissionais/progress.md   # ledger (Task 0)
src/lib/actions/agendamentos.ts                                # fix escopo (Task 7)
docs/relatorios/2026-11-29-pendencias-producao.md              # achados P1-7/P1-8 (Task 7)
```

---

### Task 0: Ledger + setup verificado

**Files:**
- Create: `.superpowers/sdd/2026-12-01-agenda-profissionais/progress.md`

- [ ] **Step 1: Criar ledger** com header padrão (sem Git; gates; db-check.cjs), spec em chat
      e as rulings: (a) teste roda no tenant Vitalia (tem 3 unidades + 4 profissionais no JP);
      (b) médico de teste = Heitor E2E (usuário real de senha própria); (c) duplo agendamento
      NÃO será "corrigido" neste plano — é decisão de produto, entra como P1-7 no relatório;
      (d) fixture SQL cross-unidade é criada e APAGADA no fim (Task 5/7).

- [ ] **Step 2: Conferir fixtures por SQL** (nomes/ids para usar nos passos):

```sql
select p.id, p.nome, p.especialidade, u.nome as unidade
from profissionais p join unidades u on u.id = p.unidade_id
where u.nome like '%Jardim Paulista%';
select id, nome from pacientes where nome in
  ('Enzo E2E Silva','Fernanda Lima Barbosa','Beatriz Rocha Toledo');
select up.nome, up.email, up.perfil, up.status, up.senha_hash is not null as tem_senha
from usuarios_perfis up
where up.nome in ('Ana','Carlos Duarte','Heitor E2E Médico');
```

      Esperado: Rafael/Helena/Vinícius/Heitor no JP; 3 pacientes; Ana `tem_senha=false`
      (demo), Carlos e Heitor `tem_senha=true`.

- [ ] **Step 3: Provar senhas via curl** (303 → `/inicio`):

```powershell
& curl.exe -s -o NUL -w "%{redirect_url}" -X POST "http://localhost:3000/api/auth/entrar" `
  -d "email=<email-do-heitor>&senha=SenhaForte123&proxima=/inicio"
```

      Se Heitor recusar (`erro=Senha%20incorreta`): Carlos gera link na UI (`/usuarios` →
      "Gerar link de acesso" na linha do Heitor) e Heitor define `SenhaForte123` de novo.
      Registrar no ledger.

**Checkpoint:** fixtures confirmadas, senhas provadas.

### Task 1: Paralelo entre profissionais (o caminho feliz)

**Ator:** Ana (recepção JP). **Horários:** dia `D+1` (manhã da execução), 09:00 e 09:00.

- [ ] **Step 1: Login Ana** — `/login` → e-mail/senha → `Entrar` (refs: `textbox "E-mail"`,
      `textbox "Senha"`, `button "Entrar"` com regex `.*?\[ref=`). Esperado: `/inicio`.

- [ ] **Step 2: Consulta 1** — `/agenda` → botão `Agendar consulta` → dialog
      `"Agendar consulta"` → `Paciente` = **Enzo E2E Silva**; `Profissional` =
      **Dr. Rafael Moraes · Clínico geral**; `Data` = D+1; `Hora` = 09:00; `Tipo` = Retorno;
      `Motivo` = "E2E entre profissionais — paralelo A". Submit `Marcar consulta`.
      Esperado: mensagem `Consulta marcada para Enzo E2E Silva.`

- [ ] **Step 3: Consulta 2 (paralela)** — reabrir dialog (snapshot fresco) →
      `Paciente` = **Fernanda Lima Barbosa**; `Profissional` = **Dra. Helena Prado ·
      Pediatria**; mesmos data/hora 09:00. Submit. Esperado: mensagem de sucesso.

- [ ] **Step 4: SQL prova a paralelidade** (2 linhas, profissionais distintos, mesma hora):

```sql
select a.inicia_em, pa.nome as paciente, pr.nome as profissional, a.status
from agendamentos a
join pacientes pa on pa.id = a.paciente_id
join profissionais pr on pr.id = a.profissional_id
where a.motivo like 'E2E entre profissionais%'
order by a.inicia_em, pr.nome;
```

      Esperado: 2 linhas 09:00, Rafael Moraes/Enzo e Helena Prado/Fernanda, status `agendado`.

- [ ] **Step 5: UI** — agenda dia (Ana) mostra as 2 consultas com `Dr. Rafael Moraes` e
      `Dra. Helena Prado` nas linhas; "Lembrete do dia" conta 2 aguardando confirmação.

**Checkpoint:** dois profissionais no MESMO horário coexistem (comportamento correto).

### Task 2: Duplo agendamento no MESMO profissional (achado esperado)

**Ator:** Ana. Mesmo D+1, 09:00, **Dr. Rafael Moraes** de novo, paciente **Beatriz Rocha Toledo**.

- [ ] **Step 1:** dialog → Beatriz + Rafael Moraes + 09:00 + motivo
      "E2E entre profissionais — conflito". Submit.

- [ ] **Step 2: Registrar o comportamento** — HOJE a action **aceita sem aviso**
      (`agendamentos.ts:17-72` não tem checagem de conflito). Se aparecer erro de conflito,
      a validação já existe (atualizar o mapa de comportamentos). Esperado REAL: sucesso.

- [ ] **Step 3: SQL** — a query da Task 1 Step 4 deve retornar **3 linhas** às 09:00,
      sendo 2 do Rafael Moraes. **Achado P1-7** (duplo agendamento silencioso) → registrar
      no ledger e depois no relatório (Task 7).

**Checkpoint:** lacuna de produto provada e documentada (não corrigida aqui).

### Task 3: Isolamento `agenda_propria` — o médico só vê o dele

**Ator:** Heitor E2E Médico (logout Ana antes).

- [ ] **Step 1: Login Heitor** — `SenhaForte123`. Esperado: `/inicio`.

- [ ] **Step 2: `/agenda` (visão dia, D+1)** — Esperado na UI: Aviso info **"Você vê apenas
      os seus horários"**; as consultas do dia são SOMENTE de `Heitor E2E Médico`
      (nenhuma linha com Rafael Moraes/Helena Prado); **SEM botão "Agendar consulta"**
      (Task mapa #1).

- [ ] **Step 3: SQL comparativo** (contagem por profissional no dia D+1 vs o que Heitor vê):

```sql
select pr.nome, count(*) from agendamentos a
join profissionais pr on pr.id = a.profissional_id
where a.inicia_em >= '<D+1>T00:00:00-03:00' and a.inicia_em < '<D+2>T00:00:00-03:00'
group by pr.nome order by pr.nome;
```

      Esperado: UI do Heitor mostra só as linhas `Heitor E2E Médico` dessa query.
      (D+1 é usado para não colidir com consultas antigas de hoje.)

- [ ] **Step 4: Visão semana** — `Segmentado` → "Semana": cartões dos 7 dias, só consultas
      do Heitor (se houver), textos "Dia livre" nos demais.

**Checkpoint:** isolamento de agenda entre profissionais provado na UI + SQL.

### Task 4: Isolamento entre profissionais NA FICHA do paciente

**Ator:** Heitor. **Paciente compartilhado:** Enzo E2E Silva (tem consulta `atendido` com
Rafael Moraes + a nova `agendado` do Task 1 — AMBAS de OUTROS profissionais).

- [ ] **Step 1: Consulta do Heitor com Enzo (fixture via UI)** — login Ana → `/agenda` →
      dialog → Paciente **Enzo E2E Silva**, Profissional **Heitor E2E Médico**, D+1,
      10:00, motivo "E2E entre profissionais — ficha do Heitor". Submit. (Médico não agenda;
      quem marca é a recepção — comportamento real de clínica.)

- [ ] **Step 2: Heitor abre a ficha** — login Heitor → `/inicio` (card "Próximo paciente" deve
      apontar Enzo 10:00) → abrir `/pacientes/<id-do-enzo>` (id da Task 0 Step 2; navegar
      direto pela URL). Seção **"Histórico de consultas"**.

- [ ] **Step 3: Assert de isolamento (mapa #4)** — Esperado: histórico mostra SOMENTE a
      consulta do próprio Heitor (10:00, `agendado`); **NÃO** aparece a do Rafael Moraes
      (`atendido`) nem a nova. SQL de verdade:

```sql
select pr.nome, a.status from agendamentos a
join profissionais pr on pr.id = a.profissional_id
where a.paciente_id = '<id-enzo>' order by a.inicia_em;
```

      (Vai listar 3+ consultas — a ficha do médico mostra só as dele; a da recepção mostra
      todas.) **Comparativo:** Ana abre a mesma ficha — histórico mostra TODAS (ela é
      recepção, escopo unidade).

- [ ] **Step 4: Contato mascarado** — na ficha vista por Heitor: telefone/CPF mascarados;
      Ana vê completos (comportamento LGPD já conhecido — amostra grátis neste fluxo).

**Checkpoint:** dois profissionais no mesmo paciente, cada um vê o próprio histórico.

### Task 5: Cross-unidade — admin agenda em outra unidade + médico enxerga em qualquer uma

**Ator:** Carlos (admin_rede) e Heitor.

- [ ] **Step 1: Carlos agenda na Santo André** — login Carlos → `/agenda?unidade=<id-santo-andre>`
      (usar o `SeletorUnidade` da tela; o `unidadeFixa` do dialog segue a unidade da URL) →
      dialog → Paciente do dropdown (da Santo André, se houver; se o dropdown vier vazio,
      usar SQL para listar `pacientes` da Santo André — se não houver paciente lá, este passo
      registra o achado de UX "unidade sem paciente não tem como agendar" e usa a unidade
      Vila Nova) → Profissional **Dr. Thiago Bittencourt · Ortopedia** → D+1, 11:00, motivo
      "E2E entre profissionais — cross-unidade". Submit.

- [ ] **Step 2: Filtro por unidade** — Carlos na visão dia: com `?unidade=<jp>` a consulta da
      Santo André NÃO aparece; com `?unidade=<santo-andre>` ela aparece com nome da unidade
      na linha (`ListaConsultas` renderiza `unidadeNome`).

- [ ] **Step 3: Fixture SQL — consulta do Heitor na Santo André** (mapa #3: médico vê a
      própria agenda em qualquer unidade; a action nunca criaria isso via UI — fixture
      documentada):

```sql
insert into agendamentos (id, rede_id, unidade_id, paciente_id, profissional_id,
  inicia_em, duracao_minutos, tipo, status, motivo, criado_em)
values (gen_random_uuid(), '<rede-vitalia>', '<id-santo-andre>',
  (select id from pacientes where nome = 'Aparecida Souza Meireles'),
  (select id from profissionais where nome = 'Heitor E2E Médico'),
  ('<D+1>T14:00:00'), 30, 'retorno', 'agendado',
  'E2E FIXTURE cross-unidade — apagar no fim', now())
returning id;
```

      (Guardar o `id` retornado para o cleanup da Task 7.)

- [ ] **Step 4: Prova** — Heitor recarrega `/agenda` (sem filtro de unidade): deve ver a
      consulta 10:00 do **JP** e a fixture 14:00 da **Santo André** — linha mostra
      `· Vitalia Care — Santo André`. SQL confere (2 linhas do Heitor, unidades distintas).

**Checkpoint:** escopo do médico é por PROFISSIONAL (não por unidade) — comportamento
desenhado, agora provado.

### Task 6: Confirmação e cancelamento entre profissionais (recepção opera a agenda dos dois)

**Ator:** Ana. (Recepção confirma/cancela consultas de QUALQUER profissional da unidade —
`mudarStatus` filtra por unidade da sessão, não por profissional.)

- [ ] **Step 1: Confirmar consulta do Rafael** — Ana em `/agenda` (dia D+1) → menu
      `Mais ações para esta consulta` (botão `⋯`) da linha do Enzo/Rafael →
      `Confirmar presença`. **P0-2 pode matar o menu** — 2 tentativas com snapshot fresco;
      se morrer, registrar evidência (log do servidor sem POST) como P0-2 (não regressão)
      e pular para o Step 3 (prova por SQL da lacuna de UI).

- [ ] **Step 2:** se o menu funcionou: SQL → status `confirmado` na consulta do Rafael.
      Repetir para CANCELAR a da Helena (`Cancelar consulta`) → SQL → `cancelado`.

- [ ] **Step 3: Regressão do escopo após o fix (Task 7)** — repetir Step 1 DEPOIS do fix
      `mudarStatus`: Ana continua conseguindo confirmar/cancelar consultas da PRÓPRIA unidade
      de qualquer profissional (o fix só adiciona `rede_id` — nada legítimo quebra).

**Checkpoint:** a recepção orquestra a agenda dos dois profissionais da unidade.

### Task 7: Achados + fix mínimo de escopo + gates

**Files:**
- Modify: `src/lib/actions/agendamentos.ts:86-96` (função `mudarStatus`)
- Modify: `docs/relatorios/2026-11-29-pendencias-producao.md`
- Modify: `.superpowers/sdd/2026-12-01-agenda-profissionais/progress.md`

- [ ] **Step 1: Fix P1-8 (escopo de rede na mudança de status)** — hoje
      `admin_rede` atualiza por ID puro (`eq(agendamentos.id, id)`) — um `admin_rede` de outra
      rede poderia alterar agendamento alheio por ID forjado. Adicionar `rede_id` em AMBOS os
      ramos (defense in depth):

```ts
await db
  .update(agendamentos)
  .set({ status: proximo })
  .where(
    sessao.perfil === "admin_rede"
      ? and(eq(agendamentos.id, id), eq(agendamentos.redeId, sessao.redeId))
      : and(
          eq(agendamentos.id, id),
          eq(agendamentos.redeId, sessao.redeId),
          eq(agendamentos.unidadeId, sessao.unidadeId ?? ""),
        ),
  );
```

      (`and` já está importado no arquivo.) Ruling: seguro — toda linha legítima do usuário
      tem o próprio `rede_id`; para `admin_rede` nada muda de comportamento, só trava o
      cross-tenant.

- [ ] **Step 2: Cleanup da fixture** — apagar a consulta SQL da Task 5 Step 3:

```sql
delete from agendamentos where motivo = 'E2E FIXTURE cross-unidade — apagar no fim'
returning id;
```

      Esperado: 1 linha (a fixture). As demais consultas E2E ficam no banco como evidência.

- [ ] **Step 3: Relatório de produção** — (a) **P1-7** (novo): duplo agendamento sem
      validação de conflito em `criarAgendamento` (mesmo profissional/mesmo horário é aceito
      silenciosamente — decisão de produto: validar ou sinalizar); (b) **P1-8** (novo, já
      RESOLVIDA no fix): `mudarStatus` sem `rede_id` para `admin_rede`; (c) atualizar o passo
      de evidência do P0-2 com o resultado do menu (Task 6).

- [ ] **Step 4: Gates** — `npm run typecheck` (PASS) → `npm run lint` (apenas
      `sidebar.tsx:51`). Se o menu da Task 6 funcionou, repetir a confirmação como
      regressão pós-fix (Step 3 da Task 6).

- [ ] **Step 5: Ledger final** — por task: passos ✓/✗, SQL de evidência, achados
      (P1-7 conflito; P1-8 fix; P0-2 evidência nova se houver; UX de unidade sem paciente),
      timestamps e os ids das consultas criadas.

**Checkpoint:** teste completo, escopo de escrita blindado, achados registrados.

---

## Self-review (feito na escrita)

- **Cobertura "entre profissionais":** paralelo (T1), conflito mesmo profissional (T2),
  isolamento de agenda (T3), isolamento de ficha/histórico (T4), permissão do médico (T3 S2),
  cross-unidade + filtro (T5), recepção operando agenda dos dois (T6), escopo de escrita
  cross-rede (T7). ✓
- **Sem placeholders** — todos os passos têm comando/SQL/esperado concretos. ✓
- **Tipos/nomes:** `mudarStatus`, `criarAgendamento`, `filtroUnidade`, `consultasDoPaciente`,
  `sessao.profissionalId` conferidos no código real. ✓
