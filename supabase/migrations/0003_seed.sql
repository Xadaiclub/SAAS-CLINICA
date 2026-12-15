-- Vitalia Care — dados de exemplo (scaffold).
-- Datas relativas a hoje, para a agenda sempre parecer viva.
-- Seguro para rodar mais de uma vez: limpa as tabelas de exemplo antes de inserir.

begin;

truncate table agendamentos, pacientes, profissionais, usuarios_perfis, unidades, redes
  restart identity cascade;

insert into redes (id, nome, slug)
values ('11111111-1111-1111-1111-111111111111', 'Vitalia Care', 'vitalia');

-- Unidades -------------------------------------------------------------------
insert into unidades (id, rede_id, nome, cidade, uf, endereco, telefone, status, abertura)
values
  ('aaaa0001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111',
   'Vitalia Care — Jardim Paulista', 'São Paulo', 'SP',
   'Rua Oscar Freire, 890 — Jardim Paulista', '(11) 3555-1200', 'ativa', current_date - interval '2 years'),
  ('aaaa0001-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111',
   'Vitalia Care — Vila Nova', 'Campinas', 'SP',
   'Av. Norte-Sul, 145 — Vila Nova', '(19) 3232-4400', 'ativa', current_date - interval '10 months'),
  ('aaaa0001-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111',
   'Vitalia Care — Santo André', 'Santo André', 'SP',
   'Rua Padre João, 45 — Centro', '(11) 4433-2210', 'implantacao', current_date - interval '20 days');

-- Profissionais --------------------------------------------------------------
insert into profissionais (id, rede_id, unidade_id, nome, especialidade, conselho_registro, telefone)
values
  ('bbbb0001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001',
   'Dr. Rafael Moraes', 'Clínico geral', 'CRM-SP 123456', '(11) 98888-1234'),
  ('bbbb0001-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001',
   'Dra. Helena Prado', 'Pediatria', 'CRM-SP 145678', '(11) 98888-5678'),
  ('bbbb0001-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001',
   'Dr. Vinícius Araújo', 'Cardiologia', 'CRM-SP 187654', '(11) 98888-9012'),
  ('bbbb0001-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000002',
   'Dra. Camila Ferraz', 'Ginecologia', 'CRM-SP 165432', '(19) 98888-4321'),
  ('bbbb0001-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000002',
   'Dra. Luíza Fontes', 'Dermatologia', 'CRM-SP 198765', '(19) 98888-8765'),
  ('bbbb0001-0000-0000-0000-000000000006', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000003',
   'Dr. Thiago Bittencourt', 'Ortopedia', 'CRM-SP 176543', '(11) 98888-2468');

-- Pacientes (dados fictícios) ------------------------------------------------
insert into pacientes (id, rede_id, unidade_id, nome, cpf, telefone, email, data_nascimento, convenio)
values
  ('cccc0001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001',
   'Marina Alves Ribeiro', '39054468022', '(11) 98123-4567', 'marina.ribeiro@email.com', '1978-04-12', 'Unimed'),
  ('cccc0001-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001',
   'João Carlos Pereira', '28719384055', '(11) 99456-7890', 'joao.pereira@email.com', '1956-11-30', 'Bradesco Saúde'),
  ('cccc0001-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001',
   'Fernanda Lima Barbosa', '45678912033', '(11) 97001-2233', null, '1992-07-08', 'Particular'),
  ('cccc0001-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001',
   'Roberto Nogueira Campos', '51234098766', '(11) 96543-2198', 'roberto.campos@email.com', '1949-02-19', 'SulAmérica'),
  ('cccc0001-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001',
   'Aparecida Souza Meireles', '69872014509', '(11) 95678-4400', null, '1968-09-25', 'Amil'),
  ('cccc0001-0000-0000-0000-000000000006', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001',
   'Gustavo Pinheiro Duarte', '73401298756', '(11) 98210-7766', 'gustavo.duarte@email.com', '1985-01-03', 'Unimed'),
  ('cccc0001-0000-0000-0000-000000000007', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001',
   'Beatriz Rocha Toledo', '81023476511', '(11) 99887-3120', null, '2015-06-14', 'Bradesco Saúde'),
  ('cccc0001-0000-0000-0000-000000000008', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001',
   'Henrique Salles Moreira', '90981234700', '(11) 97456-8890', 'henrique.moreira@email.com', '1974-12-21', 'Particular'),
  ('cccc0001-0000-0000-0000-000000000009', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000002',
   'Talia Oliveira Braga', '12093847566', '(19) 98123-9900', 'talia.braga@email.com', '1990-03-17', 'Unimed'),
  ('cccc0001-0000-0000-0000-000000000010', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000002',
   'Marcelo Andrade Queiroz', '33012784599', '(19) 99345-1234', null, '1963-08-02', 'Amil'),
  ('cccc0001-0000-0000-0000-000000000011', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000002',
   'Sandra Ferreira Antunes', '44301298734', '(19) 97654-8877', 'sandra.antunes@email.com', '1981-10-09', 'Particular'),
  ('cccc0001-0000-0000-0000-000000000012', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000002',
   'Paulo César Machado', '55890123477', '(19) 98765-4321', null, '1971-05-28', 'SulAmérica'),
  ('cccc0001-0000-0000-0000-000000000013', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000003',
   'Luciana Bastos Neves', '66012384590', '(11) 96543-1000', 'luciana.neves@email.com', '1995-04-05', 'Unimed'),
  ('cccc0001-0000-0000-0000-000000000014', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000003',
   'Eduardo Franco Pinho', '77091234088', '(11) 99876-2001', null, '1988-11-11', 'Particular');

-- Usuários e perfis ----------------------------------------------------------
-- Senha de exemplo para todos: clinica123
insert into usuarios_perfis (id, rede_id, unidade_id, profissional_id, nome, email, perfil, status, telefone, ultimo_acesso)
values
  ('dddd0001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', null, null,
   'Carlos Duarte', 'carlos.duarte@vitaliacare.com.br', 'admin_rede', 'ativo', '(11) 99999-0001',
   now() - interval '3 hours'),
  ('dddd0001-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001', null,
   'Marta Lima', 'marta.lima@vitaliacare.com.br', 'gestor_unidade', 'ativo', '(11) 99999-0002',
   now() - interval '1 day'),
  ('dddd0001-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001', null,
   'Ana Souza', 'ana.souza@vitaliacare.com.br', 'recepcao', 'ativo', '(11) 99999-0003',
   now() - interval '20 minutes'),
  ('dddd0001-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001',
   'bbbb0001-0000-0000-0000-000000000001',
   'Dr. Rafael Moraes', 'rafael.moraes@vitaliacare.com.br', 'medico', 'ativo', '(11) 99999-0004',
   now() - interval '35 minutes'),
  ('dddd0001-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001',
   'bbbb0001-0000-0000-0000-000000000002',
   'Dra. Helena Prado', 'helena.prado@vitaliacare.com.br', 'medico', 'ativo', '(11) 99999-0005',
   now() - interval '2 days'),
  ('dddd0001-0000-0000-0000-000000000006', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000002', null,
   'Bruna Cardoso', 'bruna.cardoso@vitaliacare.com.br', 'recepcao', 'ativo', '(19) 99999-0006',
   now() - interval '5 days'),
  ('dddd0001-0000-0000-0000-000000000007', '11111111-1111-1111-1111-111111111111', 'aaaa0001-0000-0000-0000-000000000001', null,
   'Diego Ramos', 'diego.ramos@vitaliacare.com.br', 'recepcao', 'convite_pendente', null, null);

-- Agendamentos ---------------------------------------------------------------
do $$
declare
  rede uuid := '11111111-1111-1111-1111-111111111111';
  jp uuid := 'aaaa0001-0000-0000-0000-000000000001';
  cn uuid := 'aaaa0001-0000-0000-0000-000000000002';
  sa uuid := 'aaaa0001-0000-0000-0000-000000000003';
  rafael uuid := 'bbbb0001-0000-0000-0000-000000000001';
  helena uuid := 'bbbb0001-0000-0000-0000-000000000002';
  vinicius uuid := 'bbbb0001-0000-0000-0000-000000000003';
  camila uuid := 'bbbb0001-0000-0000-0000-000000000004';
  luiza uuid := 'bbbb0001-0000-0000-0000-000000000005';
  thiago uuid := 'bbbb0001-0000-0000-0000-000000000006';
  marina uuid := 'cccc0001-0000-0000-0000-000000000001';
  joao uuid := 'cccc0001-0000-0000-0000-000000000002';
  fernanda uuid := 'cccc0001-0000-0000-0000-000000000003';
  roberto uuid := 'cccc0001-0000-0000-0000-000000000004';
  aparecida uuid := 'cccc0001-0000-0000-0000-000000000005';
  gustavo uuid := 'cccc0001-0000-0000-0000-000000000006';
  beatriz uuid := 'cccc0001-0000-0000-0000-000000000007';
  henrique uuid := 'cccc0001-0000-0000-0000-000000000008';
  talia uuid := 'cccc0001-0000-0000-0000-000000000009';
  marcelo uuid := 'cccc0001-0000-0000-0000-000000000010';
  sandra uuid := 'cccc0001-0000-0000-0000-000000000011';
  paulo uuid := 'cccc0001-0000-0000-0000-000000000012';
  luciana uuid := 'cccc0001-0000-0000-0000-000000000013';
  eduardo uuid := 'cccc0001-0000-0000-0000-000000000014';
begin
  -- Hoje — Jardim Paulista
  insert into agendamentos (rede_id, unidade_id, paciente_id, profissional_id, inicia_em, duracao_minutos, tipo, status, motivo) values
    (rede, jp, marina, rafael, (current_date + time '08:00') at time zone 'America/Sao_Paulo', 30, 'retorno', 'confirmado', 'Reavaliar pressão alta'),
    (rede, jp, joao, rafael, (current_date + time '08:45') at time zone 'America/Sao_Paulo', 30, 'primeira_consulta', 'agendado', 'Dor lombar há duas semanas'),
    (rede, jp, fernanda, helena, (current_date + time '09:30') at time zone 'America/Sao_Paulo', 30, 'retorno', 'confirmado', 'Vacina da gripe e rotina'),
    (rede, jp, roberto, vinicius, (current_date + time '10:00') at time zone 'America/Sao_Paulo', 45, 'exame', 'agendado', 'Eletrocardiograma de rotina'),
    (rede, jp, aparecida, rafael, (current_date + time '10:30') at time zone 'America/Sao_Paulo', 30, 'retorno', 'agendado', 'Entrega de resultado de exames'),
    (rede, jp, gustavo, vinicius, (current_date + time '14:00') at time zone 'America/Sao_Paulo', 30, 'primeira_consulta', 'confirmado', 'Palpitações ao esforço'),
    (rede, jp, beatriz, helena, (current_date + time '15:15') at time zone 'America/Sao_Paulo', 30, 'retorno', 'agendado', 'Alergias na pele'),
    (rede, jp, henrique, rafael, (current_date + time '16:30') at time zone 'America/Sao_Paulo', 30, 'retorno', 'cancelado', 'Reagendou por trabalho'),
    (rede, jp, roberto, rafael, (current_date + time '17:00') at time zone 'America/Sao_Paulo', 30, 'retorno', 'agendado', 'Revisão de medicação');

  -- Hoje — Vila Nova e Santo André
  insert into agendamentos (rede_id, unidade_id, paciente_id, profissional_id, inicia_em, duracao_minutos, tipo, status, motivo) values
    (rede, cn, talia, camila, (current_date + time '09:00') at time zone 'America/Sao_Paulo', 30, 'retorno', 'confirmado', 'Rotina ginecológica'),
    (rede, cn, marcelo, luiza, (current_date + time '11:00') at time zone 'America/Sao_Paulo', 30, 'primeira_consulta', 'agendado', 'Manchas na pele'),
    (rede, cn, sandra, camila, (current_date + time '15:30') at time zone 'America/Sao_Paulo', 45, 'exame', 'agendado', 'Ultrassom de controle'),
    (rede, sa, luciana, thiago, (current_date + time '10:00') at time zone 'America/Sao_Paulo', 45, 'primeira_consulta', 'confirmado', 'Dor no joelho'),
    (rede, sa, eduardo, thiago, (current_date + time '11:30') at time zone 'America/Sao_Paulo', 30, 'retorno', 'agendado', 'Retorno pós-avaliação');

  -- Ontem — histórico com atendimentos e uma falta
  insert into agendamentos (rede_id, unidade_id, paciente_id, profissional_id, inicia_em, duracao_minutos, tipo, status, motivo) values
    (rede, jp, marina, rafael, (current_date - interval '1 day' + time '09:00') at time zone 'America/Sao_Paulo', 30, 'retorno', 'atendido', 'Consulta de rotina'),
    (rede, jp, fernanda, helena, (current_date - interval '1 day' + time '10:00') at time zone 'America/Sao_Paulo', 30, 'retorno', 'atendido', 'Dor de ouvido'),
    (rede, jp, joao, rafael, (current_date - interval '1 day' + time '11:30') at time zone 'America/Sao_Paulo', 30, 'primeira_consulta', 'faltou', 'Não compareceu'),
    (rede, cn, sandra, camila, (current_date - interval '1 day' + time '14:30') at time zone 'America/Sao_Paulo', 30, 'retorno', 'atendido', 'Resultado de exame');

  -- Últimos 7 dias — faltas para o indicador do gestor
  insert into agendamentos (rede_id, unidade_id, paciente_id, profissional_id, inicia_em, duracao_minutos, tipo, status, motivo) values
    (rede, jp, gustavo, vinicius, (current_date - interval '3 days' + time '09:30') at time zone 'America/Sao_Paulo', 30, 'primeira_consulta', 'faltou', 'Faltou sem avisar'),
    (rede, jp, beatriz, helena, (current_date - interval '4 days' + time '16:00') at time zone 'America/Sao_Paulo', 30, 'retorno', 'atendido', 'Check-up pediátrico'),
    (rede, jp, aparecida, rafael, (current_date - interval '5 days' + time '08:30') at time zone 'America/Sao_Paulo', 30, 'retorno', 'atendido', 'Pressão e glicemia'),
    (rede, cn, paulo, luiza, (current_date - interval '2 days' + time '13:00') at time zone 'America/Sao_Paulo', 30, 'retorno', 'faltou', 'Reagendado pelo paciente');

  -- Próximos dias — semana cheia
  insert into agendamentos (rede_id, unidade_id, paciente_id, profissional_id, inicia_em, duracao_minutos, tipo, status, motivo) values
    (rede, jp, marina, rafael, (current_date + interval '1 day' + time '08:30') at time zone 'America/Sao_Paulo', 30, 'retorno', 'agendado', 'Revisão de exames'),
    (rede, jp, henrique, vinicius, (current_date + interval '1 day' + time '15:00') at time zone 'America/Sao_Paulo', 45, 'primeira_consulta', 'agendado', 'Cardiologia — primeira visita'),
    (rede, jp, beatriz, helena, (current_date + interval '2 days' + time '10:00') at time zone 'America/Sao_Paulo', 30, 'retorno', 'confirmado', 'Acompanhamento pediátrico'),
    (rede, jp, gustavo, rafael, (current_date + interval '3 days' + time '09:00') at time zone 'America/Sao_Paulo', 30, 'retorno', 'agendado', 'Resultado de laboratório'),
    (rede, cn, talia, camila, (current_date + interval '3 days' + time '11:00') at time zone 'America/Sao_Paulo', 30, 'retorno', 'agendado', 'Rotina'),
    (rede, sa, luciana, thiago, (current_date + interval '4 days' + time '14:00') at time zone 'America/Sao_Paulo', 45, 'retorno', 'agendado', 'Fisioterapia do joelho');
end $$;

commit;
