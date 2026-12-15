-- Vitalia Care — RLS do prontuário
-- Mesmos helpers e eixos do 0002_rls.sql: REDE (tenant), UNIDADE e a regra
-- especial do profissional (só a própria agenda). Requer os claims
-- rede_id, unidade_id e perfil no JWT (Custom Access Token Hook).
--
-- ALINHAMENTO COM O APP (review da Fase 1): o escopo de leitura é
-- NÍVEL-PACIENTE, espelhando podeVerProntuarioPaciente()
-- (src/lib/data/prontuario.ts):
--   admin_rede → rede inteira;
--   gestor_unidade → pacientes da própria unidade (via pacientes.unidade_id,
--     e não da anotação — anotação avulsa grava na unidade da sessão);
--   medico → pacientes com QUALQUER consulta dele (o prontuário é do
--     paciente: anotações de outros médicos no paciente compartilhado são
--     visíveis, igual no app web).
-- `force row level security` segue o padrão do 0002 (mesmo o owner passa
-- pelas policies).
-- Re-executável: cada policy tem `drop policy if exists` antes do create.

-- ---------------------------------------------------------------------------
-- prontuario_anotacoes
-- ---------------------------------------------------------------------------

alter table public.prontuario_anotacoes enable row level security;
alter table public.prontuario_anotacoes force row level security;

drop policy if exists anotacoes_leitura on public.prontuario_anotacoes;
create policy anotacoes_leitura on public.prontuario_anotacoes
for select using (
  (public.perfil_atual() = 'admin_rede'
    and rede_id = public.rede_atual())
  or (public.perfil_atual() = 'gestor_unidade'
    and exists (select 1 from public.pacientes p
      where p.id = prontuario_anotacoes.paciente_id
        and p.rede_id = public.rede_atual()
        and p.unidade_id = public.unidade_atual()))
  or (public.perfil_atual() = 'medico'
    and exists (select 1 from public.agendamentos a
      where a.paciente_id = prontuario_anotacoes.paciente_id
        and a.rede_id = public.rede_atual()
        and a.profissional_id = public.profissional_atual()))
);

drop policy if exists anotacoes_insercao on public.prontuario_anotacoes;
create policy anotacoes_insercao on public.prontuario_anotacoes
for insert with check (
  public.perfil_atual() = 'medico'
  and rede_id = public.rede_atual()
  and (
    consulta_id is null
    or exists (select 1 from public.agendamentos a
      where a.id = prontuario_anotacoes.consulta_id
        and a.rede_id = public.rede_atual()
        and a.profissional_id = public.profissional_atual())
  )
);

drop policy if exists anotacoes_edicao on public.prontuario_anotacoes;
create policy anotacoes_edicao on public.prontuario_anotacoes
for update using (
  autor_id = public.usuario_atual() and now() < editavel_ate
) with check (
  autor_id = public.usuario_atual() and now() < editavel_ate
);

-- Sem policy de delete: anotação é permanente (correção = nova anotação).

-- ---------------------------------------------------------------------------
-- prontuario_anotacao_versoes — visíveis a quem lê a anotação-mãe
-- (o predicado repete o da anotacoes: referenciar a tabela-mãe aqui não
-- recursa, porque a policy de anotacoes não toca em versoes)
-- ---------------------------------------------------------------------------

alter table public.prontuario_anotacao_versoes enable row level security;
alter table public.prontuario_anotacao_versoes force row level security;

drop policy if exists versoes_leitura on public.prontuario_anotacao_versoes;
create policy versoes_leitura on public.prontuario_anotacao_versoes
for select using (
  exists (
    select 1 from public.prontuario_anotacoes pa
    where pa.id = prontuario_anotacao_versoes.anotacao_id
      and (
        (public.perfil_atual() = 'admin_rede'
          and pa.rede_id = public.rede_atual())
        or (public.perfil_atual() = 'gestor_unidade'
          and exists (select 1 from public.pacientes p
            where p.id = pa.paciente_id
              and p.rede_id = public.rede_atual()
              and p.unidade_id = public.unidade_atual()))
        or (public.perfil_atual() = 'medico'
          and exists (select 1 from public.agendamentos a
            where a.paciente_id = pa.paciente_id
              and a.rede_id = public.rede_atual()
              and a.profissional_id = public.profissional_atual()))
      )
  )
);

-- Insert/update/delete em versões: nenhuma policy (só o backend com service
-- role escreve snapshots; o app nunca edita versão).

-- ---------------------------------------------------------------------------
-- prontuario_documentos — leitura como anotações; escrita só médico
-- ---------------------------------------------------------------------------

alter table public.prontuario_documentos enable row level security;
alter table public.prontuario_documentos force row level security;

drop policy if exists documentos_leitura on public.prontuario_documentos;
create policy documentos_leitura on public.prontuario_documentos
for select using (
  (public.perfil_atual() = 'admin_rede'
    and rede_id = public.rede_atual())
  or (public.perfil_atual() = 'gestor_unidade'
    and exists (select 1 from public.pacientes p
      where p.id = prontuario_documentos.paciente_id
        and p.rede_id = public.rede_atual()
        and p.unidade_id = public.unidade_atual()))
  or (public.perfil_atual() = 'medico'
    and exists (select 1 from public.agendamentos a
      where a.paciente_id = prontuario_documentos.paciente_id
        and a.rede_id = public.rede_atual()
        and a.profissional_id = public.profissional_atual()))
);

drop policy if exists documentos_insercao on public.prontuario_documentos;
create policy documentos_insercao on public.prontuario_documentos
for insert with check (
  public.perfil_atual() = 'medico'
  and rede_id = public.rede_atual()
  and (
    consulta_id is null
    or exists (select 1 from public.agendamentos a
      where a.id = prontuario_documentos.consulta_id
        and a.rede_id = public.rede_atual()
        and a.profissional_id = public.profissional_atual())
  )
);

-- Sem policy de update/delete: documento gerado é permanente.

-- ---------------------------------------------------------------------------
-- prontuario_anexos
-- ---------------------------------------------------------------------------

alter table public.prontuario_anexos enable row level security;
alter table public.prontuario_anexos force row level security;

drop policy if exists anexos_leitura on public.prontuario_anexos;
create policy anexos_leitura on public.prontuario_anexos
for select using (
  (public.perfil_atual() = 'admin_rede'
    and rede_id = public.rede_atual())
  or (public.perfil_atual() = 'gestor_unidade'
    and exists (select 1 from public.pacientes p
      where p.id = prontuario_anexos.paciente_id
        and p.rede_id = public.rede_atual()
        and p.unidade_id = public.unidade_atual()))
  or (public.perfil_atual() = 'medico'
    and exists (select 1 from public.agendamentos a
      where a.paciente_id = prontuario_anexos.paciente_id
        and a.rede_id = public.rede_atual()
        and a.profissional_id = public.profissional_atual()))
);

drop policy if exists anexos_insercao on public.prontuario_anexos;
create policy anexos_insercao on public.prontuario_anexos
for insert with check (
  public.perfil_atual() = 'medico'
  and rede_id = public.rede_atual()
);

drop policy if exists anexos_exclusao on public.prontuario_anexos;
create policy anexos_exclusao on public.prontuario_anexos
for delete using (
  autor_id = public.usuario_atual()
  and (
    (anotacao_id is null
      and now() < criado_em + interval '24 hours')
    or exists (select 1 from public.prontuario_anotacoes pa
      where pa.id = prontuario_anexos.anotacao_id
        and pa.autor_id = public.usuario_atual()
        and now() < pa.editavel_ate)
  )
);
