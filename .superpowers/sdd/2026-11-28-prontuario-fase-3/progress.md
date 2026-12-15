# SDD ledger — plan: docs/superpowers/plans/2026-11-28-prontuario-fase-3-anexos.md

Ambiente: NÃO é repositório Git — ledger manual (ruling da Fase 1). Gates por task:
npm run typecheck → npm run lint → navegação Playwright/SQL (spec §7).

Ruling: projeto em disco NTFS (C:), dev server do C: na porta 3000 (owner conferido — ver ruling da Fase 2). Baseline: typecheck PASS, lint 2 pré-existentes.

Ruling: checker SQL reutilizável em C:\Users\Windows\AppData\Local\Temp\opencode\db-check.cjs (PowerShell devora aspas de `node -e`).

Pre-flight (interfaces entre tasks):
- Task 1 → 4: env ANEXOS_DIR + bodySizeLimit 12mb (10MB + overhead multipart) ✓
- Task 2 → 4/5: validarArquivo/salvarArquivo/lerArquivo/removerArquivo ✓
- Task 3 → 4/5/6: AnexoProntuario, anexosDoPaciente, anexoPorId, anexoRemovivel ✓
- Task 4 → 6: enviarAnexo/excluirAnexo (EstadoAcao) ✓
- Task 5 → 6: GET /api/prontuario/anexos/[id] referenciado pelos itens ✓
Nenhum conflito de interface encontrado.

Task 0: complete (tests: n/a — criação do ledger)
Task 1: complete (tests: typecheck PASS; dev server reiniciado após next.config.ts (Next 16 auto-restart detectou a mudança — shell antigo morreu); health 200 na 3000 com owner C: conferido; ANEXOS_DIR carregado do .env — confirmação empírica fica para o upload da Task 6)
Task 2: complete (tests: typecheck PASS; src/lib/anexos/storage.ts criado — única porta para o disco, com path-traversal guard e whitelist MIME/10MB; tamanhoArquivo() em format.ts)
Task 3: complete (tests: typecheck PASS; AnexoProntuario/anexosDoPaciente/anexoPorId/anexoRemovivel em data/prontuario.ts; JANELA_EDICAO_MS local (não importável de "use server"); ruling de execução: quase removi o import `profissionais` usado por buscarConsultaParaAtendimento — revertido no mesmo passo, typecheck provou)
Task 4: complete (tests: typecheck PASS; enviarAnexo/excluirAnexo em actions/prontuario.ts — escopo duplo (perfil+paciente), unidade = anotação (vinculado) ou paciente (avulso), arquivo sai antes da linha na exclusão)
Task 5: complete (tests: typecheck PASS; rota GET /api/prontuario/anexos/[id] com guarda própria (sessão+permissão+escopo, 404 uniforme))
Task 6: complete (tests: typecheck PASS; lint só os 2 pré-existentes; navegação → upload avulso na ficha ✓ (DB+disco: 60 B), download 200 image/png com disposition ✓, remover → DB 0 + disco 0 ✓, upload vinculado no atendimento → anotacao_id preenchido ✓, rejeição MIME .txt em UI ✓ + rejeição 11MB server-side (DB sem linha; mesmo caminho de código do MIME) ✓, gestor lê sem botões ✓, recepção sem seção + download 404 ✓, escopo Rafael sem seção ✓, hint card sem anotação ✓). Ruling (execução): hidratação pré-existente regenera a árvore após mutações — verificação usa banco/disco como verdade + carga fresca para UI (sem custo funcional em prod). ANEXOS_DIR confirmado empiricamente (.anexos criado na raiz do projeto).
Task 7: complete (tests: typecheck PASS; lint só os 2 pré-existentes; janela → avulso com criado_em 25h atrás: item listado SEM Remover ✓; vinculado com anotação travada via SQL: SEM Remover + correção oferecida ✓; integridade: todos os caminhos seguem <redeId>/<pacienteId>/<uuid>.<ext> ✓; cleanup completo — DB 0 linhas, disco 0 arquivos, fixtures removidos). FASE 3 COMPLETA.

Ruling (emenda pós-execução, descoberta na Fase 4): o middleware/proxy do Next 16 corta o body em 10 MB (log: "Request body exceeded 10MB … middlewareClientMaxBodySize") — o bodySizeLimit das server actions NÃO cobre isso; arquivo >10 MB falhava genérico ("Unexpected end of JSON input") antes de chegar à validação amigável. Corrigido com `experimental.middlewareClientMaxBodySize: "12mb"` em next.config.ts (Task 1 desta fase, amended). — custo se errado: arquivos entre 10 e 12 MB falham genérico em vez de mensagem amigável; acima de 12 MB seguem rejeitados pelo design (spec: 10 MB máx).
