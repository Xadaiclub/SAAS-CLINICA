-- Vitalia Care — Ficha clínica resumida (Fase 2)
-- Listas simples em pacientes. RLS: a tabela pacientes já tem policies no
-- 0002 (row-level por rede/unidade) — colunas novas não precisam de policy.

alter table pacientes
  add column alergias text[] not null default '{}',
  add column condicoes_cronicas text[] not null default '{}',
  add column medicacoes_continuas text[] not null default '{}';
