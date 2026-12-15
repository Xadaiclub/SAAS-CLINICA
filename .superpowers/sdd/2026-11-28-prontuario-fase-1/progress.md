# SDD ledger — plan: docs/superpowers/plans/2026-11-28-prontuario-fase-1.md

Ambiente: D:\CLINICA-SAAS NÃO é repositório Git (sem commits/worktree/BASE). Os scripts bash do skill (sdd-workspace/task-start/task-done/review-package) dependem de git e não rodam neste Windows.

Ruling: ledger mantido manualmente neste arquivo, mesmo formato (`Task N: complete (tests: <command> → <result>)`); BASE não existe — a revisão final usa a lista de arquivos criados/modificados (File Structure do plano) em vez de git diff. — custo: sem histórico de commits; o ledger é o único registro de progresso.

Ruling: sub-skills `superpowers:test-driven-development`, `superpowers:verification-before-completion` e `superpowers:finishing-a-development-branch` não existem na lista de skills deste ambiente — os gates por task são os passos de verificação do próprio plano (typecheck → lint → navegação Playwright/SQL), conforme spec §7 (o repo não tem test runner). — custo: cobertura é navegacional, sem testes unitários.

Pre-flight (interfaces entre tasks):
- Task 1 → 4/5/6/7: `prontuarioAnotacoes`/`prontuarioAnotacaoVersoes`/`prontuarioDocumentos`/`prontuarioAnexos` + tipos $inferSelect — nomes conferidos entre produto e consumo ✓
- Task 3 → 5/6/7/8: ações `prontuario.ver`/`prontuario.anotar` na MATRIZ vs `autorizarAcao`/`exigirPermissao` ✓
- Task 4 → 5/6/7: `podeVerProntuarioPaciente`, `buscarConsultaParaAtendimento`, `anotacaoDaConsulta`, `anotacoesDoPaciente`, `versoesDasAnotacoes` + `AnotacaoProntuario`/`VersaoProntuario`/`ConsultaAtendimento` ✓
- Task 5 → 6/7: `salvarAnotacao`/`editarAnotacao` com assinatura `(estado: EstadoAcao, formData)` compatível com useActionState/FormDialog ✓
- Task 6 → 7: `EditarAnotacaoDialog` props `(anotacaoId, queixa, observacao, conduta)` vs uso no anotacao-card ✓
Nenhum conflito de interface encontrado.

Task 1: complete (tests: npm run typecheck → PASS; SQL check → TABELAS: prontuario_anexos, prontuario_anotacao_versoes, prontuario_anotacoes, prontuario_documentos)
Task 2: complete (tests: npm run typecheck → PASS; 0005_prontuario_rls.sql criado — roda só no Supabase)
Task 3: complete (tests: npm run typecheck → PASS; 5 ações + ROTAS_PROTEGIDAS /atendimento e /prontuario)
Task 4: complete (tests: npm run typecheck → PASS; src/lib/data/prontuario.ts com escopo centralizado)
Task 5: complete (tests: npm run typecheck → PASS; src/lib/actions/prontuario.ts salvarAnotacao/editarAnotacao)

Task 6: Ruling: `Date.now()` durante render viola `react-hooks/purity` — plano previa comparação inline no page; resolvido com helper `anotacaoEditavel()` em `src/lib/data/prontuario.ts` (mesma semântica, impureza fora do componente). — custo se errado: anotação poderia aparecer editável fora da janela; helper é o mesmo usado na Task 7.
Task 6: Ruling: lint tem 2 erros PRÉ-EXISTENTES (`sidebar.tsx:50`, `form-dialog.tsx:56` — `react-hooks/set-state-in-effect`), ambos em arquivos que o plano não modifica (verificados pela primeira vez nesta sessão; não são regressão do plano). Corrigi-los é escopo além do plano e toca `form-dialog` compartilhado por todos os dialogs. Gate da task: lint sem erros em arquivos criados/modificados pelo plano. — custo se errado: dívida técnica de lint continua existindo (pré-existente); sinalizada ao parceiro no relatório final.
Task 6: Ruling: mensagem de sucesso do useActionState não permanece visível após revalidatePath (observação menor; a transição de estado na tela confirma o sucesso). — custo: feedback momentâneo; UI de dialog (Task 7) fecha no ok, mesmo padrão do app.

Task 6: complete (tests: npm run typecheck → PASS; npm run lint → 2 erros pré-existentes apenas; navegação Playwright → /atendimento salva anotação, badge Agendado→Atendido, botão Editar presente; SQL → status=atendido + linha em prontuario_anotacoes com consulta_id)

Task 7: Ruling: perda de interatividade após save + `router.refresh()` — causa-raiz confirmada no log do servidor: **hydration mismatch pré-existente** em `LayoutAplicado`/`Sidebar` (server renderiza header mobile; cliente espera `<Suspense>` — React regenera a árvore no cliente e o estado dos dialogs morre). Código pré-existente ao módulo; agravado pela instabilidade do disco. Reproduzido também no fluxo pré-existente "Cadastrar paciente". Carga fresca restaura. — custo: em dev nesta máquina, dialogs podem morrer após um save até reload; fix do hydration é escopo separado (Task futura / Fase 2).

Task 8: Ruling: dev server caiu durante a revisão final com falhas de E/S do disco removível (`UNKNOWN lstat 'D:\'`, `ENOENT typescript/package.json` — pendrive FAT32 desconectando). Reiniciado e `HEALTH OK`. Não é problema do código. — custo: ambiente instável; migração para disco NTFS local recomendada no relatório.


Task 7: complete (tests: npm run typecheck → PASS; npm run lint → 2 pré-existentes; navegação → ficha com seção Prontuário + anotação por consulta + avulsa (badge Avulsa) + botões Editar/Nova anotação; interatividade validada em carga fresca)

Task 8: complete (tests: npm run typecheck → PASS; npm run lint → 2 pré-existentes, nenhum em arquivo do plano; navegação completa → Step 1-2 (médico registra/edita, versão v1 auditable ✓ SQL), Step 3 (janela expirada: Editar some + aviso; janela restaurada depois ✓), Step 4 (gestor lê sem escrever ✓), Step 5 (admin lê outra unidade ✓), Step 6 (recepção: sem seção + /atendimento→/sem-acesso ✓; escopo: Rafael não vê seção em paciente sem consulta dele ✓))

Final: fixed "Gate de status da consulta ausente" (Important 1) — page + action bloqueiam cancelado/faltou; `proximo` do início só aponta para agendado/confirmado; spec §5.1 corrigida (contradição interna da spec resolvida por ruling). Verificação: navegação → /atendimento de consulta cancelada = 404 do app ✓; consulta atendida abre com Editar ✓; edição transacional salva ✓ (SQL: v1+v2+atual corretos); typecheck PASS, lint 2 pré-existentes.
Final: fixed "Escritas não atômicas + corrida de versão" (Important 2) — `db.transaction` em salvarAnotacao (insert + flip de status) e editarAnotacao (`SELECT FOR UPDATE` + snapshot + update serializados). Verificação: typecheck PASS; navegação → edição salva com v2 no SQL; corrida real não reproduzível em single-thread de teste — a constraint `unique` + lock cobrem o caso.
Final: fixed "RLS 0005 divergente do app" (Important 3) — policies reescritas com escopo NÍVEL-PACIENTE (espelham podeVerProntuarioPaciente: gestor via pacientes.unidade_id; médico via exists-consulta-no-paciente), `force row level security` nas 4 tabelas e `drop policy if exists` (re-executável, padrão do 0002). Verificação: smoke test em banco scratch com stub de auth.jwt() → cadeia 0001→0002→0004→0005 executa, 9 policies criadas, 4 tabelas com force RLS.

Final: self-review executado via subagent (general) com contexto fresco — parecer completo no histórico da sessão (Strengths/Issues/Assessment: "Ready to merge: With fixes").

Final: minor (deferred): docs desatualizadas — README.md:95-98 e AGENTS.md citam só 0001–0003; incluir 0004/0005 (0005 só no Supabase).
Final: minor (deferred): prop `anotacao` morta em FormAnotacao (edição real é via EditarAnotacaoDialog).
Final: minor (deferred): N+1 em versoesDasAnotacoes (1 query de escopo por anotação) — ok na escala do scaffold.
Final: minor (deferred): tautologia anotacaoEditavel(anotacao, anotacao.autorId) no card — helper janelaAberta() seria mais claro.
Final: minor (deferred): glitch de formatação em data/prontuario.ts:215 (chave na mesma linha).
Final: minor (deferred): consultaId inválido → 500 (uuid syntax) em vez de 404 — padrão pré-existente do repo; sugerido helper uuidValido().
Final: minor (deferred): anotação avulsa com sessao.unidadeId null falha tarde (só no submit) — mitigado de origem (criarUsuario exige unidadeId); sugerido desabilitar botão ou cair para paciente.unidadeId.
Final: minor (deferred): sem maxLength nos textareas clínicos (paste gigante degrada UX, não integridade).
Final: minor (deferred): drift de nomes de constraint schema↔SQL (versao_unica_por_anotacao vs anônima no 0004); FKs do 0004 sem on delete — correto para auditoria, falta comentário.
Final: minor (deferred): coberturas de verificação pendentes — corrida de concorrência (impossível de reproduzir em single-thread), semântica de paciente compartilhado COM anotações entre dois médicos (só existe 1 médico no seed), rejeição server-side de edição expirada (testada via UI, não via chamada direta).
Final: minor (deferred): hydration mismatch pré-existente em LayoutAplicado/Sidebar (server: header mobile; client: Suspense + div hidden) — causa-raiz da perda de interatividade pós-refresh; pré-existente ao módulo, correção é escopo separado.
Final: minor (deferred): botão "Nova anotação (correção)" pós-travamento (spec §2 prevê correção por nova anotação vinculada; Fase 1 não tem UI para isso) — sugerido para Fase 2.

