# SDD ledger — plan: docs/superpowers/plans/2026-11-29-design-system-tela.md

Ambiente: NÃO é repositório Git — ledger manual (ruling da Fase 1). Gates por task:
npm run typecheck → npm run lint → navegação Playwright. Lint: 2 pré-existentes.

Ruling: spec = requisito aprovado em chat (tela de referência do design system viva;
"sempre que precisar criar algo que não existir, atualizar o design system") — sem
arquivo de spec (bounded). Decisões de escopo: admin_rede only, sem item de menu,
zero duplicação (exemplos = componentes reais; swatches via var(--token)).

Ruling: durante Task 2 os arquivos de seção são criados como STUBS (export default
função vazia) para o typecheck da página passar — as Tasks 3–6 preenchem.

Pre-flight (interfaces entre tasks):
- Task 1 → 2: designsystem.ver + rota /design-system em ROTAS_PROTEGIDAS ✓
- Task 2 → 3/4/5/6: Bloco({id,titulo,descricao,children,className}) ✓; página compõe 6 seções
- Task 5 → 5: acaoDemonstrativa (EstadoAcao) para FormDialog/Toast de exemplo ✓
Nenhum conflito de interface encontrado.

Task 0: complete (tests: n/a — criação do ledger)
Task 1: complete (tests: typecheck PASS; designsystem.ver na union+matriz (admin_rede), rota /design-system em ROTAS_PROTEGIDAS, seção "Design system vivo" no AGENTS.md confirmada)
Task 2: complete (tests: typecheck PASS; lint só os 2 pré-existentes; página /design-system com sumário por âncoras, Aviso regra viva, Bloco "Regras de uso", wrapper Bloco criado; seções como stubs). Ruling (execução): Set-Content do PowerShell interpolou nome com hífen ("function secao-tokens()") — stubs reescritos via write com PascalCase.
Task 3: complete (tests: typecheck PASS; lint só os 2 pré-existentes; SecaoTokens (swatches var(--token) — base/ação/sidebar/estados + raios e sombras), SecaoTipografia (escala real + regras); globals.css: body stack Geist-first (higiene))
Task 4: complete (tests: typecheck PASS; lint só os 2 pré-existentes; SecaoBotoes — 6 variantes com hierarquia, tamanhos/ícone/asChild, badges com tom e uso, Dot, Indicador; import Indicador no topo)
Task 5: complete (tests: typecheck PASS; lint só os 2 pré-existentes; acaoDemonstrativa/acaoDemonstrativaErro em lib/actions/design-system.ts (ambas "use server" — função local não pode virar prop de client component, ruling); SecaoFormularios com Field/Input/Textarea/Select/Label, FormDialog vivo (sucesso+erro), Dialog base, ExemploToast)
Task 6: complete (tests: typecheck PASS; lint só os 2 pré-existentes; SecaoCardsFeedback (card com ação ml-auto, 4 avisos, EstadoVazio 2 variantes, erro/carregando/skeleton) + SecaoPadroes (CabecalhoPagina, listas responsivas, máscaras LGPD renderizadas, datas, shell); ButtonExemplo usa Button real — zero duplicação)
Task 7: complete (tests: typecheck PASS; lint só os 2 pré-existentes; suíte navegacional → Carlos/admin: 12 seções renderizam (checagem de máscara corrigida: ***.680.270-** — string de teste errada, componente certo), swatch var(--primary) → rgb(14,124,102) provado no DOM, FormDialog de exemplo abre/salva/FECHA no sucesso (1ª tentativa lenta = hidratação pré-existente), Rafael → /sem-acesso ✓, mobile 390px screenshot ✓, regressão ficha ✓, toast visível ✓). DESIGN SYSTEM NO AR.

Task 8 (iteração do parceiro + revisão final):
Ruling: pedido do parceiro em chat — "opção de botão neutro". Seguiu a REGRA VIVA na ordem: implementado em ui/button.tsx (variante neutral = bg-muted text-foreground hover:brightness-95, entre secondary e ghost; JSDoc atualizada) e adicionado ao catálogo /design-system (VARIANTES + linha no bloco de tamanhos). Verificado: computed bg = rgb(238,241,240) = --muted ✓. Posterior à revisão — revisor não viu esta mudança; verificação própria no DOM.
Final: fixed I1 — exemplo de lista ensinava px-4 py-3 divergindo do padrão real px-6 py-4 (12+ listas existentes); corrigido nos 2 li. typecheck/lint ✓.
Final: fixed I2 — 2 botões primary visíveis na seção Botões (anti-padrão que a própria tela ensina a evitar); "Com ícone" → secondary; seção volta a 1 primary (provado no DOM: querySelectorAll('button.bg-primary') = 1) ✓.
Final: fixed I3 — hierarquia plana (h2 de seção + h2 de bloco irmãos, ~25 headings); Bloco ganha prop nivel?: 2|3 (default h3 dentro das seções; "Regras de uso" h2 na página). Provado no DOM: 8 h2 + 26 h3, #regras usa h2 ✓. Ruling: inconsistência era da spec herdada (plano Task 2 especificava h2 nos dois níveis).
Final: minor (deferred): M1 — sumário fora da ordem do DOM (Regras de uso listado 1º, renderizado por último).
Final: minor (deferred): M2 — datas hardcodadas no exemplo de listas ("28/11 · 08:00") enquanto o bloco Datas prega format.ts.
Final: minor (deferred): M3 — actions de exemplo não modelam autorizarAcao (inofensivas: retorno estático, sem escrita).
Final: minor (deferred): M4 — âncoras do sumário sem tabindex="-1" (foco não acompanha o salto).
Final: minor (deferred): M5 — placeholder #8b9aa0 ~2.9:1 (pré-existente, globals.css).
DESIGN SYSTEM FINALIZADA (verdict do revisor: Ready with fixes → I1/I2/I3 corrigidos; minors em ledger).

Task 8 (auditoria E2E de produção — pedido do parceiro): EXECUTADO o processo completo navegado + SQL: login senha errada/certa ✓; criar usuário (Paula, convite_pendente) ✓; primeiro login da conta ✓; salvarConta ✓; criar paciente (Enzo) ✓ (após duplo-reload — dialog morre na 1ª tentativa); agendar ✓; **confirmar consulta FALHOU (0 POSTs em 3 tentativas — bug de hidratação bloqueia fluxo central)**; atendimento+atendido ✓; gestor/admin ✓. Achado crítico no código: autenticar() sem senha por usuário (compartilhada/qualquer-≥4). Manifest file is empty recorrente no dev (disco ~6,9GB). RELATÓRIO salvo em docs/relatorios/2026-11-29-pendencias-producao.md (5 bloqueantes, 5 altas, médias/baixas, ordem sugerida).

Task 9 (RAIZ DO LOOP "Rendering..." — achada e corrigida a pedido do parceiro):
Ruling/causa: FormDialog (ui/form-dialog.tsx:57-63) — `estado.ok` PERSISTE após action bem-sucedida e `useRouter()` muda de identidade após o próprio `router.refresh()`; com `router` nas deps, o efeito re-dispara refresh() infinitamente (~1s). PROVA nos logs: cada flood de GETs (mesma URL, ~1s) começa imediatamente após UMA action bem-sucedida (criarUsuario→/usuarios; salvarConta→/configuracoes; criarAgendamento→/agenda; criarPaciente→/pacientes). O "Rendering..." do dev-tools e os erros de hidratação/regeneração eram secundários ao loop.
Fix: guarda por referência (`estadoTratado.current`) — cada estado bem-sucedido tratado UMA vez, deps completas mantidas. Efeito colateral: o erro de lint `form-dialog.tsx` (set-state-in-effect) DESAPARECEU com o refactor — restou 1 pré-existente (sidebar.tsx).
Verificação: pós-fix + restart, cadência de requests caiu de 1/s (mesma URL) para navegação normal do usuário (~4 requests/20s, páginas variando). Nota: com cache limpo (.next removido) o mismatch de hidratação continuou apontando para o shell — P0-2 do relatório segue em pé como item separado.
