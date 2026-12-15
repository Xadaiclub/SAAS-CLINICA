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

─── GO-LIVE REAL (2026-12-15/16, EasyPanel + VPS) ───

O parceiro optou por VPS + EasyPanel (Node puro, pool sempre quente — resolve o cold
connect por construção). Deployado em https://prontuario.xadaisistemas.com.br
(Dockerfile multi-stage no repo; guia docs/deploy/EASYPANEL.md).

RULING (causa dos 500 no ar — found via MCP easypanel listProjectsAndServices):
o env do EasyPanel tinha o DATABASE_URL com o placeholder LITERAL "<senha>"
(copiado do meu template). Autenticação falhava → Failed query em 0.3s → 500
"Não conseguimos carregar esta tela". Corrigido via MCP updateAppEnv (destructive)
com a senha real + formato limpo + trim das envs no código (f0646e3).
RULING (deploy via webhook): deployAppService via MCP estoura o timeout 120s do
Cloudflare no painel (524, build > 120s). Caminho: webhook de deploy do EasyPanel
POST https://painel.ciotlog.com.br/api/deploy/<token-do-serviço> (retorna 0.5s,
build async). Webhook usado com sucesso.
RULING (auto-deploy): enableAppGithubDeploy ativado via MCP — push na main
rebuilda no EasyPanel automaticamente (antes era false, por isso os commits não
subiam).

Validado no ar (2026-12-15 16:39): health {"ok":true}; diagnóstico banco "ok" com a
clínica real do parceiro (1 usuário + 1 paciente + 1 agendamento, erro null); login
de conta inexistente com mensagem correta; 3× health EasyPanel 0.7-1.5s (vs 2.1-2.8s
no Cloudflare — persistente é mais rápido); Cloudflare prontu.* segue no ar como
fallback (também 200).

Falta: parceiro logar com a conta da clínica real e usar; P1-2 e-mail; LGPD
(possível migração do banco p/ o Supabase SELF-HOSTED que já roda no VPS
(projeto supabase-prod, compose) — decisão futura do parceiro).

─── TESTE COMPLETO NO DOMÍNIO (2026-12-15 17h, credenciais do Ismael) ───

E2E completo no https://prontuario.xadaisistemas.com.br com a conta real:
1. Login Ismael Alves ✓; 2. Convites Bia (recepção) + Helena (médica) com links
capturados na UI ✓ → senhas pelos links ✓ → 3 usuários ativos, tokens únicos
consumidos ✓ → logins ✓; 3. Bia criou paciente ✓ e agendou 2× no mesmo horário
→ SQL confirmou avisar-e-permitir ✓ (aviso visual já provado); 4. Confirmar +
cancelar pelo menu ✓ (SQL confirmado/cancelado); 5. **BUG CRÍTICO DE FUSO
DESCOBERTO E CORRIGIDO**: container UTC fazia new Date('diaThora') gravar a
hora como UTC — marcar 10:00 gravava 07:00 BRT. Correção: usar dataHoraLocal
/limitesDoDia (-03:00, já existentes no format.ts) no agendamentos.ts (commit
811f8e7) + SQL +3h nos agendamentos criados antes do fix. Re-teste no ar:
agendado "11:00" → gravado 14:00Z (=11:00 BRT) ✓ e agenda exibe 11:00 ✓.
Faltou no ar (validado no local, mesmo código): atendimento com anotação.
Limpeza: dados de teste "Cliente GoLive"/"Bia GoLive"/"Helena GoLive"
mantidos no banco (o parceiro pode remover pela UI ou pedir).
