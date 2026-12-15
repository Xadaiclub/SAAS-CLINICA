-- Vitalia Care — estrutura mínima do microSaaS de redes de clínicas.
-- Ordem de execução: 0001_schema.sql -> 0002_rls.sql -> 0003_seed.sql
-- Dialect: PostgreSQL 15+ (Supabase)

create extension if not exists "pgcrypto";

-- Enums -----------------------------------------------------------------------

do $$ begin
  create type perfil as enum ('admin_rede', 'gestor_unidade', 'medico', 'recepcao');
exception when duplicate_object then null; end $$;

do $$ begin
  create type status_unidade as enum ('ativa', 'implantacao', 'inativa');
exception when duplicate_object then null; end $$;

do $$ begin
  create type status_usuario as enum ('ativo', 'convite_pendente', 'inativo');
exception when duplicate_object then null; end $$;

do $$ begin
  create type status_agendamento as enum
    ('agendado', 'confirmado', 'atendido', 'faltou', 'cancelado');
exception when duplicate_object then null; end $$;

do $$ begin
  create type tipo_agendamento as enum
    ('primeira_consulta', 'retorno', 'exame', 'avaliacao');
exception when duplicate_object then null; end $$;

-- Rede e unidades -------------------------------------------------------------

create table if not exists redes (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  slug text not null unique,
  criado_em timestamptz not null default now()
);

create table if not exists unidades (
  id uuid primary key default gen_random_uuid(),
  rede_id uuid not null references redes(id) on delete cascade,
  nome text not null,
  cidade text not null,
  uf text not null,
  endereco text not null,
  telefone text,
  status status_unidade not null default 'ativa',
  abertura date,
  criado_em timestamptz not null default now()
);

create index if not exists unidades_por_rede on unidades (rede_id);

-- Profissionais, pacientes, usuários ------------------------------------------

create table if not exists profissionais (
  id uuid primary key default gen_random_uuid(),
  rede_id uuid not null references redes(id) on delete cascade,
  unidade_id uuid not null references unidades(id) on delete cascade,
  nome text not null,
  especialidade text not null,
  conselho_registro text,
  telefone text,
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

create index if not exists profissionais_por_unidade on profissionais (unidade_id);

create table if not exists pacientes (
  id uuid primary key default gen_random_uuid(),
  rede_id uuid not null references redes(id) on delete cascade,
  unidade_id uuid not null references unidades(id) on delete cascade,
  nome text not null,
  cpf text,
  telefone text,
  email text,
  data_nascimento date,
  convenio text,
  criado_em timestamptz not null default now()
);

create index if not exists pacientes_por_unidade on pacientes (unidade_id);
create index if not exists pacientes_por_nome on pacientes (unidade_id, lower(nome));

create table if not exists usuarios_perfis (
  id uuid primary key default gen_random_uuid(),
  rede_id uuid not null references redes(id) on delete cascade,
  unidade_id uuid references unidades(id) on delete set null,
  profissional_id uuid references profissionais(id) on delete set null,
  nome text not null,
  email text not null unique,
  perfil perfil not null,
  status status_usuario not null default 'ativo',
  telefone text,
  avisos_email boolean not null default true,
  avisos_whatsapp boolean not null default true,
  criado_em timestamptz not null default now(),
  ultimo_acesso timestamptz
);

create index if not exists usuarios_por_rede on usuarios_perfis (rede_id);
create index if not exists usuarios_por_unidade on usuarios_perfis (unidade_id);

-- Agendamentos ----------------------------------------------------------------

create table if not exists agendamentos (
  id uuid primary key default gen_random_uuid(),
  rede_id uuid not null references redes(id) on delete cascade,
  unidade_id uuid not null references unidades(id) on delete cascade,
  paciente_id uuid not null references pacientes(id) on delete cascade,
  profissional_id uuid not null references profissionais(id) on delete restrict,
  inicia_em timestamptz not null,
  duracao_minutos integer not null default 30,
  tipo tipo_agendamento not null default 'retorno',
  status status_agendamento not null default 'agendado',
  motivo text,
  criado_em timestamptz not null default now()
);

create index if not exists agendamentos_por_unidade_dia
  on agendamentos (unidade_id, inicia_em);
create index if not exists agendamentos_por_profissional
  on agendamentos (profissional_id, inicia_em);
create index if not exists agendamentos_por_paciente
  on agendamentos (paciente_id, inicia_em);

-- Metadados usados pelas policies (ver 0002_rls.sql)
comment on table redes is 'Uma empresa (rede) pode ter várias unidades.';
comment on table usuarios_perfis is 'Acesso + papel + unidade. Base do isolamento por RLS.';
