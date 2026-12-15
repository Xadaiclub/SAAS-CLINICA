# SDD ledger — plan: docs/superpowers/plans/2026-11-29-self-serve-signup.md

Ambiente: NÃO é repositório Git — ledger manual. Gates: typecheck → lint (1 pré-existente:
sidebar.tsx:51) → navegação Playwright + SQL (db-check.cjs). Servidor C: na 3000 (owner conferido).

Ruling (spec): pedido do parceiro em chat — self-serve: visitante em /login cria conta de
admin de uma NOVA clínica + convida a equipe; E2E completo depois. Sem arquivo de spec (bounded).
Ruling: padrão de auth do repo — POST nativo para /api/auth/criar-conta (funciona sem JS,
como entrar/sair/como). Sem rate limit de signup nesta fase (spam de redes = P1 quota/billing).
Ruling: admin criado pelo self-serve nasce ATIVO com senha_hash (a pessoa define a senha no
próprio cadastro — sem token/convite, pois ela É quem está criando). Convidados continuam
com token por link (fluxo existente).

Pre-flight: page (form nativo) → route POST (transaction + redirecionarComSessao) ✓

Task 0: complete (tests: n/a — criação do ledger)
Task 1: complete (tests: typecheck PASS; /criar-conta pública com form nativo POST /api/auth/criar-conta,
tokens PROJETO/inicialMarca, ?erro= em Aviso; RULING pós-feedback do parceiro ("não seleciona a unidade"):
a clínica nova nasce com a UNIDADE PRINCIPAL — campos endereco/cidade/uf no form, pois criarUsuario
exige unidadeId e sem unidade o admin não convida ninguém — validado no E2E)
Task 2: complete (tests: typecheck PASS; lint só pré-existente; POST transacional redes+unidades
("— Sede")+usuarios_perfis admin_rede ATIVO com senhaHash scrypt; erros por redirect ?erro= com
mensagem específica (slug/email duplicado via pré-verificação, política de senha, confirmação);
curl: 3 erros → mensagem certa e NADA gravado no banco; criando → 303 /inicio + cookie)
Task 3: complete (tests: typecheck PASS; middleware libera /criar-conta (logado → /inicio); /login
ganhou link "Sua clínica é nova? Criar conta." ao lado da orientação de esqueci-a-senha)
Task 4: complete (tests: E2E COMPLETO — (1) signup navegado: Clínica Vida Nova → logado em /inicio;
SQL rede+unidade Sede+admin ativo s2:2b3db ✓; (2) convite Rafael (médico): PRIMEIRO tentou falhar
por bug de produto — para admin_rede a página FIXAVA a 1ª unidade (hidden) e o dialog nem mostrava
o campo; corrigido (1 unidade = fixa; multi = select) e o signup/provisionamento passaram a criar a
unidade Sede; convite criado ✓ (SQL medico convite_pendente tem_unidade) mas o LINK SUMIA da UI —
segundo bug de produto: router.refresh() no sucesso do FormDialog REMONTAVA o cliente e perdia o
estado local (aberto/mensagem); corrigido: refresh só no FECHAMENTO do dialog; validado — dialog
PERMANECE aberto com o link ✓; (3) link capturado via GerarLinkAcesso (input readOnly, sem refresh) →
/definir-senha → sucesso visível → SQL ativo s2:7d777 token consumido ✓; (4) login Rafael: nova ✓
errada ✗; agenda própria sem dados de outra rede ✓; (5) convite Téo (recepção) com link visível ✓ →
senha definida ✓ → login Téo ✓ → cadastrou paciente Clara → SQL rede vida-nova ✓; (6) Dono: /usuarios
lista 3 (sem Carlos) ✓; /pacientes mostra Clara e NÃO Aparecida/Beatriz (Vitalia) ✓; (7) Carlos demo:
clinica123 rejeitada — correto, ele tem senha própria (NovaSenha77, definida no E2E do auth-real) e
entrou com ela ✓; (8) validações: slug duplicado / e-mail duplicado / senhas divergentes → ?erro=
amigável e 0 registros ✓. GATES FINAIS: typecheck PASS; lint APENAS 1 pré-existente (sidebar.tsx:51).
Limpeza: debug temporário removido de /api/health (retorna só {ok:true}).
P1 anotados: signup sem rate limit (spam de redes — billing/quota); e-mail de convite manual (P1-2))
