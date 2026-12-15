# SDD ledger — plan: docs/superpowers/plans/2026-11-29-auth-real-postgres.md

Ambiente: NÃO é repositório Git — ledger manual. Gates: typecheck → lint (1 pré-existente:
sidebar.tsx:51) → navegação Playwright + SQL (db-check.cjs). Servidor do C: na 3000.

Ruling (spec): pendência P0-1 do relatório de produção + decisão do parceiro — auth real
direto no Postgres (senha por usuário, scrypt nativo; Supabase Auth fica para a fase de
migração da infra). Convite SEM e-mail (P1-2 segue): admin copia o link com token.

Pre-flight (interfaces entre tasks):
- Task 1 → 2/3/4/5/6: colunas senhaHash/tokenConvite/tokenExpiraEm ✓
- Task 2 → 3/4/5/6: gerarHashSenha/conferirSenha/gerarTokenConvite/SHA256/validarPoliticaSenha ✓
- Task 3 → 7: autenticar por senha ✓
- Task 4 → 6/7: tokenParaUsuario helper + /definir-senha pública ✓
- Task 5 → 7: alterarSenha ✓
- Task 6 → 7: gerarLinkAcesso + links em criarUsuario/criarRede ✓
Nenhum conflito de interface encontrado.

Task 0: complete (tests: n/a — criação do ledger)
Task 1: complete (tests: SQL → 3 colunas aplicadas; typecheck PASS. Ruling: drizzle-kit push pediu prompt interativo de conflito em shell sem TTY — aplicada a migration 0008 direto via SQL idempotente, mesmo estado final)
Task 2: complete (tests: typecheck PASS; lib/auth/senha.ts — scrypt s2:salt:hash, timingSafeEqual, política 8–72, tokens base64url + SHA256)
Task 3: complete (tests: typecheck PASS; lint 1 pré-existente; autenticar: senha por usuário via conferirSenha; MODO_DEMO preserva senha compartilhada só p/ contas SEM senhaHash; rate limit 5 falhas → 15 min com mensagem de minutos)
Task 4: complete (tests: typecheck PASS; lint 1 pré-existente; middleware libera /definir-senha; acesso.ts com definirSenhaComConvite (token hash + expiração + ativa status) e gerarLinkAcesso (gated usuarios.criar + escopo rede/unidade — merged da Task 6 neste arquivo, UI da Task 6); página + form públicos)
Task 5: complete (tests: typecheck PASS; lint 1 pré-existente; alterarSenha em conta.ts — exige senha atual se hash existe, política 8–72, limpa token de convite; AlterarSenhaForm + card Segurança em /configuracoes)
Task 6: complete (tests: typecheck PASS; lint 1 pré-existente; gerarLinkAcesso em acesso.ts (gated usuarios.criar + escopo rede/unidade/admin) + GerarLinkAcesso por linha em /usuarios (link em input readOnly); criarUsuario e criarRede retornam link de definir-senha na mensagem — criarRede retorna o link DENTRO da transação (ruling TS strict: variável usada antes de atribuída)). Ruling (execução): helper gerarTokenParaUsuario em lib/auth/convite.ts (sem "use server") — exportar de arquivo "use server" viraria endpoint público de token.
Task 7: complete (ciclo completo navegado + curl: convidar Heitor → dialog PERMANECEU aberto com o link (manterAbertoNoSucesso) ✓; token capturado → /definir-senha → senha definida → SQL status=ativo, senha_hash s2:…, token consumido (uso único ✓) ✓; login Heitor com senha NOVA ✓ e ERRADA ✗ ✓; rate limit: bloqueio com "15 minuto(s)" na 5ª falha ✓; alterarSenha (Carlos): SQL hash mudou s2:dfc28 + login com a nova ✓; contas demo (Carlos com clinica123) ✓ em MODO_DEMO. INCIDENTES: (a) regeneração de árvore escondeu a msg de sucesso e um re-submit falhou com "link inválido" — comportamento CORRETO (token de uso único); (b) "consulta falhou" transitório pós-restart — pool frio, passou. GATES FINAIS: typecheck PASS; lint APENAS 1 pré-existente (sidebar) — o erro do form-dialog foi RESOLVIDO pela refatoração (estado derivado + guard anti-loop). AUTH REAL NO POSTGRES COMPLETA.
