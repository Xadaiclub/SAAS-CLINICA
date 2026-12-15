-- Vitalia Care — Auth real (senha por usuário)
-- senha_hash: scrypt "s2:<salt>:<hash>" (hex). NULL = sem senha definida
-- (contas de exemplo em MODO_DEMO, ou recém-convidadas).
-- token_convite: SHA-256 hex do token do link de definição/redefinição
-- (expira em 48 h; novo token invalida o anterior).
-- No alvo Supabase: revogar SELECT/UPDATE destas colunas das roles de
-- aplicação (sensíveis); as policies de linha do 0002 continuam valendo.

alter table usuarios_perfis
  add column if not exists senha_hash text,
  add column if not exists token_convite text,
  add column if not exists token_expira_em timestamptz;
