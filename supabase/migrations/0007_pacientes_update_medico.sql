-- Vitalia Care — UPDATE da ficha clínica pelo médico (Fase 2, revisão final)
-- Gap apontado na revisão final: `pacientes_update` do 0002 cobre admin_rede,
-- recepcao e gestor_unidade, mas NÃO o médico — e a ficha clínica
-- (alergias/condicoes_cronicas/medicacoes_continuas) é editada só por ele
-- (`prontuario.ficha_editar`). Sem esta policy, no alvo Supabase o
-- `salvarFichaClinica` atualizaria 0 linhas e responderia "Paciente não
-- encontrado." — local não sente porque RLS não está aplicado.
-- Escopo nível-paciente, igual ao 0005: pacientes com QUALQUER consulta do
-- próprio profissional. Re-executável (padrão do 0002/0005).
-- Nota: policy é row-level — por uma chamada forjada o médico poderia
-- atualizar qualquer coluna de pacientes; o app só expõe salvarFichaClinica
-- (as 3 colunas text[]). Aceito para o scaffold: quem pode editar a ficha
-- clínica de um paciente que atende também edita o cadastro dele no app.

drop policy if exists pacientes_update_medico on pacientes;
create policy pacientes_update_medico on pacientes
  for update using (
    public.perfil_atual() = 'medico'
    and rede_id = public.rede_atual()
    and exists (select 1 from agendamentos a
      where a.paciente_id = pacientes.id
        and a.profissional_id = public.profissional_atual())
  )
  with check (
    public.perfil_atual() = 'medico'
    and rede_id = public.rede_atual()
    and exists (select 1 from agendamentos a
      where a.paciente_id = pacientes.id
        and a.profissional_id = public.profissional_atual())
  );
