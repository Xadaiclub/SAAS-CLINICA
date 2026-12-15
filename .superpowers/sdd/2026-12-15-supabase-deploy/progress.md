# SDD ledger — Supabase deploy (execução do checklist docs/deploy/PRODUCAO.md)

Data: 2026-12-15 · Plano-mãe: docs/superpowers/plans/2026-12-02-pronto-para-producao.md
Gates: typecheck PASS, lint 0 (rodeados no fim da sessão de 02/12; código não mudou hoje
exceto form-dialog — revalidado: TC 0, lint 0).

Ruling (conexão): projeto Supabase novo — host `db.<ref>.supabase.co` NÃO existe (DNS
ENOENT); acesso só pelo pooler regional. Região descoberta por probing: **aws-0-us-east-2**
(projetos novos nascem na região padrão; sa-east-1 seria o ideal LGPD — migração é decisão
do parceiro). Porta 5432 (session) p/ migrations e app local; 6543 (transaction) p/
serverless escalando (testar no deploy).
Ruling (seed): 0003 NUNCA em produção — `--skip=0003` (P0-4; base nasce vazia, entrada real
= /criar-conta).
Ruling (RLS): role `postgres` tem bypassrls=true (verificado) → app passa; proteção primária
= scoping de aplicação; RLS protege acessos externos (defesa em profundidade). O item
"token hook" do P0-3 original permanece CAÍDO (auth própria, sem Supabase Auth).

Executado:
1. Migrations 0001→0008 (7 arquivos, --skip=0003) no pooler — todas ok.
   Validação SQL: 10 tabelas, 10/10 RLS, 33 policies, 0 redes (vazia).
2. Smoke funcional contra o Supabase real (build produção local, MODO_DEMO=0):
   criar-conta (rede+unidade+admin scrypt ✓) → login Dono ✓ → convite Bia ✓ → definir
   senha (uso único) ✓ → login Bia ✓ → paciente ✓ → 2 agendamentos + conflito (P1-7:
   3 consultas idênticas gravadas — avisar-e-permitir; aviso visual provado no local
   com o mesmo código) → confirmar pelo menu (UPDATE ✓). SQL conferido a cada passo.
3. BUG FIX adicional no form-dialog: o fix anterior da reabertura era incompleto —
   `resultado` caía no `estado` velho do useActionState quando `apresentacao` era null
   (reabertura escondia o submit). Correção definitiva: `resultado = apresentacao`
   (nunca renderiza estado velho). Revalidado: reabertura LIMPA ✓.
4. Fail-fast da P0-5 provado EM PRODUÇÃO: server subiu sem AUTH_SECRET (temp limpo apagou
   o arquivo) → 3 erros logados "AUTH_SECRET ausente…" e login retornou 500 — o app
   recusa assinar sessão sem segredo ✓ (comportamento desejado).
5. Limpeza: dados de teste apagados — Supabase 0 redes/usuarios/pacientes/agendamentos
   (pronto p/ go-live). Server local de produção encerrado.
Falta (parceiro): hospedagem (Vercel) + envs (§3-4 do checklist) + smoke pós-deploy.
