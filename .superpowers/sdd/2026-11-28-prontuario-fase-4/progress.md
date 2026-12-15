# SDD ledger — plan: docs/superpowers/plans/2026-11-28-prontuario-fase-4-documentos.md

Ambiente: NÃO é repositório Git — ledger manual (ruling da Fase 1). Gates por task:
npm run typecheck → npm run lint → navegação Playwright/SQL (spec §7).

Ruling: projeto em disco NTFS (C:), dev server do C: na porta 3000 (owner conferido).
Baseline: typecheck PASS, lint 2 pré-existentes. Checker SQL reutilizável em
C:\Users\Windows\AppData\Local\Temp\opencode\db-check.cjs.

Pre-flight (interfaces entre tasks):
- Task 1 → 2/4/5: tipos/validadores do jsonb + documentosDoPaciente/documentoParaImpressao ✓
- Task 2 → 3/5: gerarReceita/gerarAtestado (EstadoAcao) ✓
- Task 3 → 5: GerarReceitaDialog/GerarAtestadoDialog ✓
- Task 4 → 5: rota /prontuario/documentos/[id] referenciada pelos "Abrir" ✓
Nenhum conflito de interface encontrado.

Task 0: complete (tests: n/a — criação do ledger)
Task 1: complete (tests: typecheck PASS; DocumentoProntuario/ConteudoReceita/ConteudoAtestado + validadores + documentosDoPaciente + documentoParaImpressao em data/prontuario.ts)
Task 2: complete (tests: typecheck PASS; gerarReceita/gerarAtestado + resolverDestinoDocumento em actions/prontuario.ts — gate prontuario.documentar, destino cancelado/faltou bloqueado, avulso usa unidade do paciente)
Task 3: complete (tests: typecheck PASS; gerar-receita-dialog (linhas dinâmicas, estado no filho do dialog) e gerar-atestado-dialog criados)
Task 4: complete (tests: typecheck PASS; lint só os 2 pré-existentes; página /prontuario/documentos/[id] FORA do (app) + BotaoImprimir + @media print em globals.css; navegação → documento inexistente = 404 ✓, recepção = /sem-acesso ✓)
Task 5: complete (tests: typecheck PASS; lint só os 2 pré-existentes; secao-documentos criada + wiring ficha/atendimento)
Task 6: complete (tests: typecheck PASS; lint só os 2 pré-existentes; suíte navegacional → receita 2 itens gerada e listada com resumo ✓, jsonb correto no SQL (itens completos + consulta vinculada + unidade) ✓, página imprimível com cabeçalho/título/paciente/itens/rodapé ✓, print CSS verificado via emulateMedia (barra none, max-width none, bg branco) ✓, atestado 3 dias + CID com período correto 28/11→30/11 (truque T12) ✓, filtro por consulta (atendimento sem avulsa, ficha com todas) ✓, gestor lê sem botões e abre documento ✓, regressão editar anotação → v1 snapshot + update ✓). RULING IMPORTANTE (execução): páginas 500aram no fim — causa-raiz ENOSPC (disco C: ~98,5% cheio; pico transitório), NÃO regressão de código; recuperou após restart com 7,4GB livres. RULING (plano): Next 16 corta body no MIDDLEWARE em 10MB (middlewareClientMaxBodySize) — config adicionada a next.config.ts além do bodySizeLimit (defeito do plano descoberto no log; 11MB falhava genérico antes da validação amigável). Escopo de documento para paciente fora do alcance coberto pelo mesmo helper podeVerProntuarioPaciente (404 com id inexistente provado). FASE 4 COMPLETA.

Final: fixed "Gestor/admin caem em /sem-acesso ao clicar Voltar num documento com consulta" (Important 1 do review) — link Voltar da página imprimível agora sempre aponta para /pacientes/<id> (a tela /atendimento exige prontuario.anotar, só médico). Verificação: navegação → gestor abre o documento, clica Voltar, chega na ficha do paciente 200 ✓ (antes: /sem-acesso). typecheck PASS, lint 2 pré-existentes.
Final: minor (deferred): middlewareClientMaxBodySize deprecada no Next 16.4.6 (alias proxyClientMaxBodySize) — funciona; renomear na migração proxy.ts (decisão separada do AGENTS.md).
Final: minor (deferred): enviarAnexo aceita anotacaoId de anotação de outro médico (mesmo paciente/rede) — sem leak, UI nunca produz; diverge do RLS 0005 (anexos_exclusao exige autor) — anexo assim criado seria removível no app e bloqueado no Supabase.
Final: minor (deferred): nomeOriginal sem cap server-side (255 chars) — request forjada estoura o Content-Disposition no download.
Final: minor (deferred): item de receita com posologia preenchida e medicamento vazio é descartado silenciosamente com ok — UX discutível, sem dano.
Final: minor (deferred): excluirAnexo revalida com consultaId null mesmo para vinculado — coberto na prática pelo router.refresh() do FormDialog.
Final: minor (deferred): SecaoAnexos/SecaoDocumentos filtram em memória (todos os registros do paciente) — pagar atenção só se o volume crescer.
Final: minor (deferred): fichaClinicaDoPaciente/podeVerProntuarioPaciente roda 3× por load da ficha — defesa em profundidade redundante, aceitável.
Final: minor (deferred): podeVerProntuarioPaciente ramo final não checa perfil medico (Fase 1, fora do delta; inalcançável via app — todo chamador checa can()).
