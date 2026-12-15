-- Vitalia Care — Prontuário (Fase 1)
-- Tabelas clínicas. Enum e tabelas de receitas/anexos ficam prontos para as
-- Fases 3–4; nesta fase só anotações têm UI.

create type tipo_documento as enum ('receita', 'atestado');

create table prontuario_anotacoes (
  id uuid primary key default gen_random_uuid(),
  rede_id uuid not null references redes(id),
  unidade_id uuid not null references unidades(id),
  paciente_id uuid not null references pacientes(id),
  consulta_id uuid references agendamentos(id),
  autor_id uuid not null references usuarios_perfis(id),
  queixa text not null default '',
  observacao text not null default '',
  conduta text not null default '',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  editavel_ate timestamptz not null default now() + interval '24 hours'
);

create index idx_anotacoes_paciente on prontuario_anotacoes(paciente_id);
create index idx_anotacoes_consulta on prontuario_anotacoes(consulta_id);

create table prontuario_anotacao_versoes (
  id uuid primary key default gen_random_uuid(),
  anotacao_id uuid not null references prontuario_anotacoes(id) on delete cascade,
  versao integer not null,
  queixa text not null default '',
  observacao text not null default '',
  conduta text not null default '',
  autor_id uuid not null references usuarios_perfis(id),
  criado_em timestamptz not null default now(),
  unique (anotacao_id, versao)
);

create table prontuario_documentos (
  id uuid primary key default gen_random_uuid(),
  rede_id uuid not null references redes(id),
  unidade_id uuid not null references unidades(id),
  paciente_id uuid not null references pacientes(id),
  consulta_id uuid references agendamentos(id),
  autor_id uuid not null references usuarios_perfis(id),
  tipo tipo_documento not null,
  conteudo jsonb not null,
  criado_em timestamptz not null default now()
);

create table prontuario_anexos (
  id uuid primary key default gen_random_uuid(),
  rede_id uuid not null references redes(id),
  unidade_id uuid not null references unidades(id),
  paciente_id uuid not null references pacientes(id),
  anotacao_id uuid references prontuario_anotacoes(id),
  autor_id uuid not null references usuarios_perfis(id),
  nome_original text not null,
  mime_type text not null,
  tamanho_bytes integer not null,
  caminho text not null,
  criado_em timestamptz not null default now()
);
