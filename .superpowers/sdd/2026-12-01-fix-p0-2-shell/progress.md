# SDD ledger — plan: docs/superpowers/plans/2026-12-01-fix-p0-2-shell.md

Ambiente: NÃO é Git — ledger manual. Gates: typecheck → lint (1 pré-existente sidebar.tsx:51).
Ruling (método): diagnosticado com systematic-debugging Fase 1-3; o teste de hipótese da
Fase 3 FOI o próprio fix (watchOptions.ignored) — aplicado durante a investigação, com
medição antes/depois. Tasks do plano documentam o já feito + o restante.
Ruling (schema): o default do Next p/ watchOptions.ignored é RegExp e o schema do webpack 5
NÃO aceita RegExp em array ("should be a non-empty string") — default reproduzido como globs.
Ruling (execução dos menus): snapshot ARIA do Playwright não inclui o popper Radix aberto e
element.click() sintético não abre o trigger (Radix abre no pointerdown) — abrir com
browser_click real e clicar itens via document.querySelector+.click(); limitação da
ferramenta de teste, não do app.

EVIDÊNCIAS (numeradas como no plano):
(1) _rsc idle 8s landing deslogada: 12-17 fetches (interceptor de fetch).
(2) [Fast Refresh] rebuilding a cada ~500-600ms sem edição de arquivo (console).
(3) 0 erros de hidratação em TODOS os console logs — diagnóstico "hidratação" era especulação.
(4) único escritor na árvore do projeto (60s): .playwright-mcp (console log +9 linhas/4s ao vivo).
(5) server log: pares GET / + probe devtools a cada ~1s (loop server-side).
(6) PÓS-FIX: _rsc 10s idle = 0.
(7) PÓS-FIX: menu "Mais ações" estável 5+s (popper, 2 itens, rsc=0).
(8) PÓS-FIX: Confirmar presença (Rafael) → SQL confirmado; Cancelar (Helena) → SQL cancelado;
    menu da conta da sidebar abre (Configurações + Ver como 4 perfis + Sair) e navega ✓.

Task 0: complete (este ledger + plano escrito com causa-raiz provada)
Task 1: complete (tests: fix aplicado em next.config.ts — webpack hook com ignored
[**/node_modules/**, **/.git/**, **/.next/**, **/.playwright-mcp/**, **/*.log]; 1ª tentativa
com RegExp no array quebrou o schema do webpack (ValidationError) — corrigida p/ globs;
servidor reiniciado, HEALTH {"ok":true})
Task 2: complete (tests: _rsc 10s idle landing deslogada = 0 — antes 12-17)
Task 3: complete (tests: menu estável 5+s; Confirmar presença → SQL confirmado ✓; Cancelar →
SQL cancelado ✓; menu da conta da sidebar + Ver como + navegação /configuracoes ✓)
Task 4: complete (tests: regressão navegacional coberta pós-fix na própria sessão — login
Ana/Carlos/Heitor, /inicio, /agenda, /pacientes, /configuracoes, submits de form (signup,
convites, agendamentos, paciente) todos funcionando; gates: typecheck PASS, lint APENAS
sidebar.tsx:51 — rodados após o fix. Nada de app mudou além do next.config (dev-only).)
Task 5: complete (tests: P0-2 reclassificada no relatório como RESOLVIDA — causa-raiz
watcher×.playwright-mcp, produção não afetada; "Ordem sugerida" item 1 atualizado; ledger
da agenda (Task 6) atualizado p/ complete pós-fix. PLANO COMPLETO — P0-2 encerrada.)
