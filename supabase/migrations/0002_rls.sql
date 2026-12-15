-- Vitalia Care — Row Level Security
-- Isolamento em dois eixos: REDE (tenant) e UNIDADE, com regra especial para
-- o profissional, que enxerga apenas a própria agenda.
--
-- As funções abaixo leem claims do JWT do Supabase Auth. Configure os claims
-- `rede_id`, `unidade_id` e `perfil` com o Custom Access Token Hook (ver README).

-- ---------------------------------------------------------------------------
-- Helpers (STABLE, sem acesso a tabelas mutáveis)
-- ---------------------------------------------------------------------------
create or replace function public.jwt_texto(chave text)
returns text language sql stable as $$
  select nullif(coalesce(auth.jwt() ->> chave, ''), '')
$$;

create or replace function public.usuario_atual()
returns uuid language sql stable as $$
  select nullif(auth.jwt() ->> 'sub', '')::uuid
$$;

create or replace function public.rede_atual()
returns uuid language sql stable as $$
  select public.jwt_texto('rede_id')::uuid
$$;

create or replace function public.unidade_atual()
returns uuid language sql stable as $$
  select public.jwt_texto('unidade_id')::uuid
$$;

create or replace function public.perfil_atual()
returns text language sql stable as $$
  select public.jwt_texto('perfil')
$$;

create or replace function public.eh_admin_rede()
returns boolean language sql stable as $$
  select public.perfil_atual() = 'admin_rede'
$$;

-- UUID do profissional vinculado ao usuário logado (perfis clínicos)
create or replace function public.profissional_atual()
returns uuid language sql stable as $$
  select profissional_id from public.usuarios_perfis
  where id = public.usuario_atual()
$$;

create or replace function public.unidade_do_profissional()
returns uuid language sql stable as $$
  select unidade_id from public.profissionais
  where id = public.profissional_atual()
$$;

-- ---------------------------------------------------------------------------
-- Ativa RLS em todas as tabelas de dados clínicos
-- ---------------------------------------------------------------------------
alter table redes           enable row level security;
alter table unidades        enable row level security;
alter table profissionais   enable row level security;
alter table pacientes       enable row level security;
alter table usuarios_perfis enable row level security;
alter table agendamentos    enable row level security;

-- ---------------------------------------------------------------------------
-- redes
-- ---------------------------------------------------------------------------
drop policy if exists redes_select on redes;
create policy redes_select on redes
  for select using (id = public.rede_atual());

drop policy if exists redes_update on redes;
create policy redes_update on redes
  for update using (public.eh_admin_rede() and id = public.rede_atual())
  with check (public.eh_admin_rede() and id = public.rede_atual());

-- ---------------------------------------------------------------------------
-- unidades
-- ---------------------------------------------------------------------------
drop policy if exists unidades_select on unidades;
create policy unidades_select on unidades
  for select using (rede_id = public.rede_atual());

drop policy if exists unidades_insert on unidades;
create policy unidades_insert on unidades
  for insert with check (public.eh_admin_rede() and rede_id = public.rede_atual());

drop policy if exists unidades_update on unidades;
create policy unidades_update on unidades
  for update using (public.eh_admin_rede() and rede_id = public.rede_atual())
  with check (public.eh_admin_rede() and rede_id = public.rede_atual());

drop policy if exists unidades_delete on unidades;
create policy unidades_delete on unidades
  for delete using (public.eh_admin_rede() and rede_id = public.rede_atual());

-- ---------------------------------------------------------------------------
-- profissionais
-- ---------------------------------------------------------------------------
drop policy if exists profissionais_select on profissionais;
create policy profissionais_select on profissionais
  for select using (
    rede_id = public.rede_atual()
    and (
      public.eh_admin_rede()
      or unidade_id = public.unidade_atual()
      or unidade_id = public.unidade_do_profissional()
    )
  );

drop policy if exists profissionais_insert on profissionais;
create policy profissionais_insert on profissionais
  for insert with check (
    rede_id = public.rede_atual()
    and (
      public.eh_admin_rede()
      or (public.perfil_atual() = 'gestor_unidade' and unidade_id = public.unidade_atual())
    )
  );

drop policy if exists profissionais_update on profissionais;
create policy profissionais_update on profissionais
  for update using (
    rede_id = public.rede_atual()
    and (
      public.eh_admin_rede()
      or (public.perfil_atual() = 'gestor_unidade' and unidade_id = public.unidade_atual())
    )
  )
  with check (
    rede_id = public.rede_atual()
    and (
      public.eh_admin_rede()
      or (public.perfil_atual() = 'gestor_unidade' and unidade_id = public.unidade_atual())
    )
  );

drop policy if exists profissionais_delete on profissionais;
create policy profissionais_delete on profissionais
  for delete using (public.eh_admin_rede() and rede_id = public.rede_atual());

-- ---------------------------------------------------------------------------
-- pacientes (LGPD: unidade delimita a visão; profissional vê só quem atende)
-- ---------------------------------------------------------------------------
drop policy if exists pacientes_select on pacientes;
create policy pacientes_select on pacientes
  for select using (
    rede_id = public.rede_atual()
    and (
      public.eh_admin_rede()
      or unidade_id = public.unidade_atual()
      or (
        public.perfil_atual() = 'medico'
        and exists (
          select 1 from public.agendamentos a
          where a.paciente_id = pacientes.id
            and a.profissional_id = public.profissional_atual()
        )
      )
    )
  );

drop policy if exists pacientes_insert on pacientes;
create policy pacientes_insert on pacientes
  for insert with check (
    rede_id = public.rede_atual()
    and (
      public.eh_admin_rede()
      or (unidade_id = public.unidade_atual()
          and public.perfil_atual() in ('recepcao', 'gestor_unidade'))
    )
  );

drop policy if exists pacientes_update on pacientes;
create policy pacientes_update on pacientes
  for update using (
    rede_id = public.rede_atual()
    and (
      public.eh_admin_rede()
      or (unidade_id = public.unidade_atual()
          and public.perfil_atual() in ('recepcao', 'gestor_unidade'))
    )
  )
  with check (
    rede_id = public.rede_atual()
    and (
      public.eh_admin_rede()
      or (unidade_id = public.unidade_atual()
          and public.perfil_atual() in ('recepcao', 'gestor_unidade'))
    )
  );

drop policy if exists pacientes_delete on pacientes;
create policy pacientes_delete on pacientes
  for delete using (public.eh_admin_rede() and rede_id = public.rede_atual());

-- ---------------------------------------------------------------------------
-- agendamentos
-- ---------------------------------------------------------------------------
drop policy if exists agendamentos_select on agendamentos;
create policy agendamentos_select on agendamentos
  for select using (
    rede_id = public.rede_atual()
    and (
      public.eh_admin_rede()
      or unidade_id = public.unidade_atual()
      or profissional_id = public.profissional_atual()
    )
  );

drop policy if exists agendamentos_insert on agendamentos;
create policy agendamentos_insert on agendamentos
  for insert with check (
    rede_id = public.rede_atual()
    and (
      public.eh_admin_rede()
      or (unidade_id = public.unidade_atual()
          and public.perfil_atual() in ('recepcao', 'gestor_unidade'))
    )
  );

-- Recepção e gestor mudam status; o profissional só mexe na própria agenda.
drop policy if exists agendamentos_update_recepcao on agendamentos;
create policy agendamentos_update_recepcao on agendamentos
  for update using (
    rede_id = public.rede_atual()
    and (
      public.eh_admin_rede()
      or (unidade_id = public.unidade_atual()
          and public.perfil_atual() in ('recepcao', 'gestor_unidade'))
    )
  )
  with check (
    rede_id = public.rede_atual()
    and (
      public.eh_admin_rede()
      or (unidade_id = public.unidade_atual()
          and public.perfil_atual() in ('recepcao', 'gestor_unidade'))
    )
  );

drop policy if exists agendamentos_update_medico on agendamentos;
create policy agendamentos_update_medico on agendamentos
  for update using (profissional_id = public.profissional_atual())
  with check (profissional_id = public.profissional_atual());

drop policy if exists agendamentos_delete on agendamentos;
create policy agendamentos_delete on agendamentos
  for delete using (
    public.eh_admin_rede()
    or (unidade_id = public.unidade_atual()
        and public.perfil_atual() = 'gestor_unidade')
  );

-- ---------------------------------------------------------------------------
-- usuarios_perfis: vê a si mesmo; admin_rede vê a rede; gestor vê a unidade
-- ---------------------------------------------------------------------------
drop policy if exists usuarios_select on usuarios_perfis;
create policy usuarios_select on usuarios_perfis
  for select using (
    id = public.usuario_atual()
    or (
      rede_id = public.rede_atual()
      and (
        public.eh_admin_rede()
        or unidade_id = public.unidade_atual()
      )
    )
  );

drop policy if exists usuarios_insert on usuarios_perfis;
create policy usuarios_insert on usuarios_perfis
  for insert with check (
    rede_id = public.rede_atual()
    and (
      public.eh_admin_rede()
      or (
        public.perfil_atual() = 'gestor_unidade'
        and unidade_id = public.unidade_atual()
        and perfil <> 'admin_rede'
      )
    )
  );

drop policy if exists usuarios_update on usuarios_perfis;
create policy usuarios_update on usuarios_perfis
  for update using (
    rede_id = public.rede_atual()
    and (
      id = public.usuario_atual()
      or public.eh_admin_rede()
      or (
        public.perfil_atual() = 'gestor_unidade'
        and unidade_id = public.unidade_atual()
        and perfil <> 'admin_rede'
      )
    )
  )
  with check (
    rede_id = public.rede_atual()
    and (
      id = public.usuario_atual()
      or public.eh_admin_rede()
      or (
        public.perfil_atual() = 'gestor_unidade'
        and unidade_id = public.unidade_atual()
        and perfil <> 'admin_rede'
      )
    )
  );

drop policy if exists usuarios_delete on usuarios_perfis;
create policy usuarios_delete on usuarios_perfis
  for delete using (public.eh_admin_rede() and rede_id = public.rede_atual());

-- ---------------------------------------------------------------------------
-- Força RLS mesmo para o dono das tabelas (recomendado no Supabase)
-- ---------------------------------------------------------------------------
alter table pacientes       force row level security;
alter table agendamentos    force row level security;
alter table usuarios_perfis force row level security;
