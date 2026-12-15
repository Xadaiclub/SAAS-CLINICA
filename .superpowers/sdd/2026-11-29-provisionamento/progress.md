# SDD ledger — plano: provisionamento de clínicas (criarRede + back-office) — 2026-11-29

Ambiente: NÃO é repositório Git — ledger manual. Gates: typecheck → lint (1 pré-existente:
sidebar.tsx:50, após o fix do form-dialog) → navegação Playwright + SQL.

Ruling (spec): requisito aprovado em chat — dono do SaaS provisiona nova clínica (rede +
admin) sem SQL manual. Decisões: ação nova `redes.provisionar` na matriz com
["admin_rede"] (para o middleware passar) MAS a página e a action re-checam
`ehDonoDoSaas(sessao.email)` contra `SAAS_OWNER_EMAIL` no .env — SEM o env, ninguém
provisiona (falha fechada). Sem item de menu (back-office). Rota /redes.

Pre-flight: page → data/redes.listarRedes(); page/dialog → actions/redes.criarRede (EstadoAcao) ✓

Task 0: complete (tests: n/a — criação do ledger)
Task 1: complete (tests: typecheck PASS; lint 1 pré-existente (sidebar — o do form-dialog sumiu no fix do loop); permissions (redes.provisionar admin_rede + rota /redes) + dono.ts (ehDonoDoSaas por SAAS_OWNER_EMAIL, falha fechada) + .env (carlos.duarte = dono demo) + action criarRede (transaction rede+admin, validações slug/email/duplicados) + data/redes.listarRedes + /redes (lista + NovaRedeDialog) )
Task 2: complete (tests: typecheck PASS; lint 1 pré-existente; E2E → Carlos (dono): back-office lista Vitalia Care, criou Hospital Santa Clara via dialog ✓ SQL (rede + admin admin@santaclara.com.br convite_pendente, transação) ✓; NOVO ADMIN admin@santaclara.com.br logou na PRÓPRIA rede ✓, /pacientes VAZIO (isolamento entre redes provado!) ✓, /redes → /sem-acesso (não é dono) ✓. PROVISIONAMENTO COMPLETO E VERIFICADO.)

Task 3 (rebrand Prontu + landing / — pedido do parceiro):
Ruling: tokens em src/lib/projeto.ts (nome "Prontu", tituloPadrao, descricao, tagline, diferenciais, inicialMarca) — fonte única; metadata do layout raiz, marca do sidebar (P derivado), tela de login e placeholders herdam. Dados demo de tenant ("Vitalia Care — Jardim Paulista" em 0003/seed) ficam como estão: são DADO de tenant, não marca do produto.
Implementado: layout metadata (template %s · Prontu) ✓; sidebar Marca via tokens ✓; login reescrito com tokens + MODO_DEMO gating (login-form ganha prop modoDemo: bloco de contas de exemplo e prefill de senha somem em produção) ✓; credenciais: copy de erro neutralizada (sem "Nesta demonstração..." em produção) ✓; globals.css/nova-unidade placeholders atualizados ✓; .env MODO_DEMO=1 (dev).
Landing / criada (src/app/page.tsx): middleware abriu exceção para / (pública; logado → /inicio) ✓; seções: hero (tagline do token, 1 primary), app-frame com a UI real (agenda + prontuário em cards dos componentes), recursos (4, honestos com o código), faixa grafite "Seguro por padrão" (RLS/máscaras/transações — reais), perfis, CTA final, footer. Sem fotos fake/testemunhos inventados — copy factual.
Verificação: / deslogado renderiza landing (hero/CTA/segurança/perfis ✓, metadata "Prontu — Gestão de clínicas e prontuário" ✓, screenshot landing-prontu-desktop.png); logado / → /inicio ✓ (middleware). Gates: typecheck PASS; lint 1 pré-existente. Nota: skill design-taste aplicada como regras no stack do projeto (sem kit standalone); gate scripts da skill não rodam contra Next dev com perfis/cookies — verificação foi navegada.
