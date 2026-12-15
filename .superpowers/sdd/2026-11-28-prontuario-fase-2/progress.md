# SDD ledger — plan: docs/superpowers/plans/2026-11-28-prontuario-fase-2-ficha-clinica.md

Ambiente: NÃO é repositório Git — ledger manual (ruling da Fase 1). Gates por task:
npm run typecheck → npm run lint → navegação Playwright/SQL (spec §7).

Ruling: projeto MIGRADO para disco NTFS (C:\Users\Windows\CLINICA-SAAS) antes da execução — as Global Constraints sobre FAT32 `D:`/instabilidade de disco ficam obsoletas. A flag `--webpack` em dev/build permanece (remoção é decisão separada do AGENTS.md) e `scripts/dev.mjs` segue necessário (env de usuário `DATABASE_URL=file:./dev.db` ainda sabota o `pg`). Postgres local intacto: 4 tabelas do prontuário confirmadas em vitalia_db. — custo se errado: nenhum funcional; docs do AGENTS.md sobre D:\ ficam desatualizadas (sinalizado ao parceiro).

Ruling: baseline pré-execução = typecheck PASS, lint com exatamente os 2 erros pré-existentes da Fase 1 (sidebar.tsx:50, form-dialog.tsx:56 — react-hooks/set-state-in-effect). Qualquer erro novo é regressão deste plano.

Pre-flight (interfaces entre tasks):
- Task 1 → 2/3/4/5: colunas pacientes.alergias/condicoes_cronicas/medicacoes_continuas (text[] → string[] no $inferSelect) — schema.ts espelha 0006 ✓
- Task 2 → 3/4/5: fichaClinicaDoPaciente(sessao, pacienteId) → FichaClinica | null; consumida por action (escopo), card e páginas ✓
- Task 3 → 4/5: salvarFichaClinica(estado, formData) com campos pacienteId/alergias/condicoesCronicas/medicacoesContinuas repetidos — bate com os `<input name=...>` do dialog ✓
- Task 4 → 5: FichaClinicaCard({ficha, acaoEditar?}) e EditarFichaClinicaDialog({pacienteId, ficha}) reusados no atendimento ✓
Nenhum conflito de interface encontrado.

Task 0: complete (tests: n/a — apenas criação do ledger)

Ruling: dev server zumbi do `D:\CLINICA-SAAS` ocupava a porta 3000 (PIDs 31548/17912 + segundo par 36356/35976) — o health check e TODA a navegação inicial batiam no servidor antigo, que servia o código pré-Fase 2 (por isso a seção Prontuário renderizou sem a ficha clínica). O servidor do `C:` tinha caído na porta 3001. Resolvido: zumbis mortos, servidor do `C:` reiniciado na 3000 (owner confirmado via Get-NetTCPConnection). — custo se errado: navegação teria validado código antigo o tempo todo; verificação só vale com o owner da porta conferido.

Task 1: complete (tests: npm run typecheck → PASS; drizzle-kit push → Changes applied; SQL → alergias, condicoes_cronicas, medicacoes_continuas em pacientes)
Task 2: complete (tests: npm run typecheck → PASS; fix formatação linha 215 + FichaClinica/fichaClinicaDoPaciente em data/prontuario.ts)
Task 3: complete (tests: npm run typecheck → PASS; salvarFichaClinica gated por prontuario.ficha_editar + escopo; cap server-side 2000/5000 em lerConteudo)
Task 4: complete (tests: typecheck PASS; lint só os 2 pré-existentes; navegação → card Ficha clínica na ficha, edit/salva/badges ✓, SQL arrays ✓, reabrir dialog = estado do servidor ✓, remover tudo → EstadoVazio ✓, gestor lê SEM Editar ✓). Ruling (execução): login demo tem os nomes reais do seed (Marta Lima / Carlos Duarte) — o plano citava "Marta Lopes"/"Carlos", aproximados; seed governa.
Task 5: complete (tests: typecheck PASS; lint só os 2 pré-existentes; navegação → criação com form+ficha ✓; correção: janela expirada via SQL → Editar some → "Nova anotação (correção)" → nova linha na mesma consulta (SQL: 2 anotações, mais nova primeiro) → tela mostra a nova com janela renovada ✓; ficha editável no atendimento → reflete na ficha (revalidate) ✓; gestor → /sem-acesso ✓). Ruling (execução): Playwright refs ficam stale após revalidate — operar sempre de snapshot fresco (sem custo funcional).
Task 6: complete (tests: grep README/AGENTS → 0004/0005/0006 presentes; AGENTS.md linha única corrigida (espelho schema + ordem das migrations))
Task 7: complete (tests: typecheck PASS; lint só os 2 pré-existentes; suite navegacional 7/7 → médico edita/reabre ✓, regressão salvar anotação→atendido (SQL) ✓, correção pós-travamento ✓, gestor lê sem Editar + /sem-acesso no atendimento ✓, admin cross-unidade vê ficha sem Editar ✓, recepção sem seção clínica ✓, escopo Rafael sem seção em paciente sem consulta dele ✓). FASE 2 COMPLETA.

Final: fixed "RLS: pacientes_update do 0002 não cobre medico" (Important 2 do review) — migration 0007_pacientes_update_medico.sql (policy row-level com escopo nível-paciente igual ao 0005, re-executável, padrão do repo) + README/AGENTS atualizados (ordem 0001→0007). Verificação: smoke test da cadeia 0001→0007 em banco scratch com stub de auth.jwt() → executa, policy pacientes_update_medico presente no catálogo junto das demais 32, scratch descartado. Nota aceita no comentário da migration: policy é row-level (chamada forjada poderia atualizar qualquer coluna; o app só expõe as 3 text[]).
