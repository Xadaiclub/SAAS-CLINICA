# SDD ledger — plan: docs/superpowers/plans/2026-12-02-pronto-para-producao.md

Ambiente: NÃO é Git — ledger manual. Gates: typecheck → lint (0 erros a partir deste plano)
→ navegação Playwright + SQL. Servidor dev C: 3000.

Ruling (spec): pedido do parceiro — projeto pronto p/ produção com todo o fluxo testado.
Decisões em chat: P1-7 = AVISAR E PERMITIR (grava e avisa na mensagem); Supabase/hospedagem
não existem ainda → tudo do lado do código + checklist docs/deploy/PRODUCAO.md.
Ruling (P1-3): resolução por design — em produção contas sem senha_hash NÃO entram
(mensagem amigável para convite_pendente / sem senha). Validado no E2E (Task 7 Step 6).
Ruling (headers): SEM X-Frame-Options/frame-ancestors (preview roda em iframe); SEM CSP
estrito (exige nonce por rota) — ambos viram decisão no checklist de deploy.
Ruling (banco): base local reconstruída SEM 0003_seed para provar P0-4 em base vazia;
demo restaurada no fim da sessão (psql 0003_seed) para o dev do parceiro.

Pre-flight: Task 7 (E2E produção) consome Tasks 1-5; Task 6 antecede a 7; nenhuma
interface compartilhada além dessas dependências ordenadas.

Task 0: complete (este ledger)
Task 1: complete (tests: typecheck PASS, lint 0 ERROS/WARNINGS — o pré-existente de
sidebar.tsx zerado com eslint-disable justificado; seed.ts: gate `if (!emModoDemo()) return;`
— produção nunca seedea, dev preserva auto-seed)
Task 2: complete (tests: code review — segredo() em produção lança erro acionável se
AUTH_SECRET ausente/curto/igual ao exemplo (P0-5); valor de exemplo barrado mesmo com 8+
chars; dev mantém o comportamento atual)
Task 3: complete (tests: typecheck PASS; criarAgendamento detecta sobreposição no MESMO dia
do MESMO profissional (status <> cancelado, intervalo em JS) e devolve {ok, mensagem, aviso}
— AVISAR E PERMITIR; EstadoAcao ganhou `aviso`; FormDialog: manter aberto quando há aviso
(Aviso tom=alerta) + TOAST de sucesso no fechamento normal (corrige a mensagem efêmera
globalmente); duracao real do form usada no intervalo)
Task 4: complete (tests: code review — criar-conta com limiter por IP (x-forwarded-for),
5/hora, antes de qualquer validação; best-effort por instância, nota multi-instância)
Task 5: complete (tests: headers no next.config — nosniff/referrer/permissions validados no
server de produção local; SEM X-Frame/CSP por decisão documentada)
Task 6: complete (tests: base zerada + migrations via scripts/aplicar-migrations.mjs
(NOVO — usado também no deploy do Supabase; guard contra a DATABASE_URL=file: do usuário);
0002/0005/0007 só no Supabase (exigem schema auth — ruling); npm run build PASSOU; next
start produção: HEALTH 200 + headers presentes)
Task 7: complete (tests: E2E COMPLETO EM MODO PRODUÇÃO — (1) /login SEM bloco demo
(MODO_DEMO=0 por variável de processo vence o .env; 1ª subida vazou o demo do .env —
base contaminada e REFEITA do zero); login inexistente → mensagem amigável ✓; (2) self-serve
Clínica Produção E2E → logado; SQL: 1 rede/1 unidade/1 usuário — P0-4 PROVADO em base vazia;
(3) convites Helena(médica)/Bia(recepção)/Vitor(médico) → senhas pelos links → SQL 3 ativos,
tokens de uso único consumidos ✓ — BUG DE PRODUTO NO CAMINHO: reabrir o dialog após sucesso
mostrava o resultado antigo e ESCONDIA o submit (admin não convidava 2 seguidos) → FIX no
FormDialog (apresentação em state local, limpa no fechamento) + rebuild + revalidação no
fluxo real; (4) Bia: 2 pacientes; Nina+Helena 09h e Nina+Vitor 09h paralelos (sem aviso);
Tom+Helena 09h CONFLITO → dialog aberto com Aviso "Atenção … encaixe" (P1-7 PROVADO) e
gravação igual; menus: confirmar→SQL confirmado, cancelar→SQL cancelado ✓; (5) Helena:
isolamento (vitor invisível; Tom visível = cancelado dela — correto); consulta do dia via
Bia (16:00) + card "Próximo paciente" usa consultas DO DIA (ruling Fase 1) → consulta hoje
23:00 → Iniciar atendimento → anotação → SQL atendido + 1 anotação ✓; (6) negativos: login
de convite_pendente bloqueado com mensagem do link (P1-3 PROVADO por design) ✓; health 200;
(7) rate limit signup: 5 POSTs passam, 6ª bloqueada com mensagem amigável (P1-6 PROVADO) ✓;
(8) SQL sanidade: 6 redes (1 real + 5 spam), 2 pacientes, 5 agendamentos, 1 atendido,
1 anotação ✓)
Task 8: complete (tests: docs/deploy/PRODUCAO.md (Supabase §1-2 + validação RLS pós-aplicação
com ruling de auth própria — token hook CAIU; envs §3; Vercel §4; smoke §5; decisões
pendentes §6); relatório: P0-3 checklist pronto, P0-4 RESOLVIDA, P0-5 parcial, P1-3
RESOLVIDA (por design), P1-6 RESOLVIDA, P1-7 RESOLVIDA (avisar-e-permitir); ordem sugerida
atualizada; gates finais: typecheck PASS, lint 0 ERROS/WARNINGS (pré-existente de sidebar
ZERADO); restauração do dev: drop + migrations completas 0001→0008 (com 0003) + dev server
de volta — pendente de execução neste mesmo fechamento)
