# SDD ledger — plan: docs/superpowers/plans/2026-12-01-agendamentos-entre-profissionais.md

Ambiente: NÃO é repositório Git — ledger manual (padrão da sessão, sem commits/BASE;
scripts task-start/task-done de Git não se aplicam). Gates: typecheck → lint (1 pré-existente:
sidebar.tsx:51) → navegação Playwright + SQL (db-check.cjs). Servidor dev na 3000.
TDD do skill: adaptado por ruling — plano de TESTE navegacional (sem suíte automatizada no
repo); a "prova" de cada passo é o Expected comparado a output real (UI + SQL); o fix da
Task 7 é verificado por typecheck/lint + regressão navegacional (Task 6 Step 3).

Ruling (spec): teste roda no tenant Vitalia (3 unidades + 4 profissionais no JP) — pedido do
parceiro: "teste de agendamentos entre profissionais". Médico de teste = Heitor E2E (usuário
real com senha própria); recepção = Ana (demo MODO_DEMO); admin = Carlos.
Ruling: duplo agendamento NÃO será corrigido neste plano — decisão de produto; entra como
P1-7 no relatório. Fix deste plano = escopo de rede em mudarStatus (P1-8).
Ruling: fixture SQL cross-unidade é criada (Task 5) e APAGADA no fim (Task 7) — a action
nunca a criaria via UI (dropdown de profissional é filtrado por unidade).
Ruling: asserts de HORA na UI evitados (fuso America/Sao_Paulo × TZ do servidor) — hora
certa é no SQL (inicia_em); UI asserta nomes/contagens/status.

Pre-flight: Task 6 (confirmar/cancelar) consome mudarStatus que a Task 7 altera —
dependência ORDENADA (fix após os testes, regressão navegacional depois do fix); nenhuma
outra interface compartilhada entre tasks.

Task 0: complete (tests: HEALTH {"ok":true}; fixtures SQL — JP aaaa0001-…0001 com Rafael
bbbb0001-…0001, Helena …0002, Vinícius …0003, Heitor 9fd6a5be-6f3b-4715-b991-5b0ce09edadd;
Enzo 1840f05e-f863-419d-aa1a-18e0340b45ed, Fernanda cccc0001-…0003, Beatriz …0007,
Aparecida …0005; Santo André aaaa0001-…0003; rede 11111111-…; Ana recepção JP
tem_senha=false (demo); Carlos/Heitor tem_senha=true; senhas provadas via curl →
/inicio: ANA clinica123 ✓, HEITOR SenhaForte123 ✓, CARLOS NovaSenha77 ✓. D+1 = 2026-12-02.)
Task 1: complete (tests: Ana logou; consulta 1 Enzo+Rafael Moraes e consulta 2
Fernanda+Helena Prado, ambas 2026-12-02 09:00 (-03:00) via UI → SQL: 2 linhas 12:00Z
profissionais distintos status agendado ✓; UI D+1: 2 linhas com nomes dos 2 profissionais,
contagem "2 consultas", lembrete "2 de 2 consultas" ✓. Ruling: mensagem de sucesso do
FormDialog é efêmera (fecha+refresh remonta) — persistência SQL é a prova; vale para todos
os submits do plano. Ruling: /agenda sem ?data abre em HOJE — navegar sempre com
?visao=dia&data=2026-12-02 para os asserts de D+1.)
Task 2: complete (tests: Beatriz+Rafael Moraes 09:00 aceito SEM aviso de conflito
(dialog fechou, erroExibido=false) → SQL: Rafael Moraes com consultas_09h=2
("Beatriz Rocha Toledo | Enzo E2E Silva") → ACHADO P1-7 CONFIRMADO (duplo agendamento
(conflict, relatório na Task 7).
Task 4: complete (tests: Ana criou consulta Enzo+Heitor 02/12 10:00 (SQL 13:00Z ✓, 3 consultas
do Enzo no banco); FICHA DO HEITOR: "Consultas marcadas" 1 à frente = SÓ a dele (10:00,
Agendado) — as 2 do Rafael invisíveis ✓; "Histórico" vazio — a `atendido` do Rafael (30/11)
invisível ✓ (consultasDoPaciente filtra por profissionalId, passadas/futuras); contato
mascarado ✓; COMPARATIVO ANA: 2 à frente (Rafael 09:00 + Heitor 10:00 — ela vê de TODOS) ✓.
Ruling: plano errado no comparativo — recepção NÃO vê o card "Histórico de consultas"
(`pacientes.ver_historico` não vale para recepcao; página mostra "Histórico clínico é restrito
ao profissional responsável e ao gestor da unidade") — matiz de LGPD desenhado, melhor que o
esperado; o comparativo correto da recepção é o card de futuras.
Ruling: Heitor vê a ANOTAÇÃO de prontuário do Rafael sobre Enzo — DESENHO da fase 4
(prontuário nível-PACIENTE: `pacienteId`+`redeId` sem filtro por profissional, prontuario.ts
191-199; continuidade do cuidado). Consultas são nível-PROFISSIONAL; prontuário é
nível-PACIENTE. Custa se errado: se o produto quiser prontuário por-profissional, é decisão
de produto futura (não vazamento).)
Task 5: complete (tests: Carlos agendou Eduardo+Thiago na Santo André 02/12 11:00 (SQL
14:00Z, unidade SA ✓) — dropdowns do dialog filtrados por unidade (prof só Thiago, paciente
só Eduardo/Luciana) ✓; filtro JP: 4 consultas SEM Thiago ✓ / filtro SA: Thiago+Eduardo SEM
Rafael ✓, unidade na linha ✓; FIXTURE SQL id 04faa76d-81f7-4b5a-b142-6c21e094448e
(Aparecida+Heitor na SA 14:00) → Heitor sem filtro: 2 consultas (Enzo JP + Aparecida SA com
nome da unidade), Rafael/Helena/Thiago invisíveis ✓ — escopo do médico é por PROFISSIONAL
desenhado e provado.)
Task 6: complete — PÓS-FIX P0-2 (2026-12-02): o loop watcher×.playwright-mcp foi corrigido
(next.config watchOptions.ignored — plano 2026-12-01-fix-p0-2-shell) e o menu passou a
funcionar: Confirmar presença na consulta do Rafael → SQL `confirmado` ✓; Cancelar a da
Helena → SQL `cancelado` ✓; menu da conta da sidebar + "Ver como" ✓. Evidências do loop e do
pós-fix no ledger 2026-12-01-fix-p0-2-shell.
Task 7: complete (tests: FIX P1-8 aplicado em src/lib/actions/agendamentos.ts (mudarStatus:
rede_id nos 2 ramos — admin_rede deixa de atualizar por ID puro); SEMÂNTICA PROVADA por SQL:
id da fixture visto pela rede vitalia=1 (buraco ANTES do fix) × 0 linhas com rede_id de outra
rede (depois) × 24 agendamentos legítimos JP alcançáveis pela query pós-fix (nada legítimo
quebra); CLEANUP: fixture 04faa76d apagada (returning id ✓); RELATÓRIO: P1-7 (duplo
agendamento sem aviso — decisão de produto pendente), P1-8 (RESOLVIDA), P0-2 com evidência
nova (menu morre 3/3, recepção não confirma pela UI; forms/dialogs sobrevivem); GATES:
typecheck PASS, lint APENAS sidebar.tsx:51 (pré-existente). ESTADO FINAL DO BANCO: 5
consultas E2E agendadas (4 JP: Rafael×2 09:00, Helena 09:00, Heitor 10:00; 1 SA: Thiago
11:00) + atendido de 30/11 intacto. Self-review (sem Git → sem review-package/subagent,
padrão da sessão): diff do fix relido — cláusulas corretas, `and` já importado, tipo
OK (typecheck), risco de regressão zero (cláusula mais restritiva só remove acesso
cross-tenant que nenhuma UI gera). TESTE DE AGENDAMENTOS ENTRE PROFISSIONAIS: COMPLETO.)
Task 3: complete (tests: Heitor logou; D+1 na UI: aviso "Você vê apenas os seus horários"
✓, SEM botão "Agendar consulta" ✓ (medico sem agenda.criar), 0 consultas (estado vazio)
✓; visão semana: 7/7 cartões "Dia livre", sem Rafael/Helena/pacientes de outros ✓; SQL
comparativo D+1: Helena 1, Rafael 2, Thiago 1 (resíduo de teste anterior), Heitor 0 —
UI do médico ⊂ SQL, isolamento agenda_propria PROVADO ✓.)
