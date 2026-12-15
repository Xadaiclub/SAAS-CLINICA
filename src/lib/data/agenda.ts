import { and, asc, eq, gte, lt, sql } from "drizzle-orm";

import { db } from "@/db";
import { agendamentos, pacientes, profissionais, unidades } from "@/db/schema";
import type { Sessao } from "@/lib/auth/server";
import { chaveDia, limitesDoDia, segundaDaSemana, somarDias } from "@/lib/format";
import { filtroUnidade } from "@/lib/data/escopo";

export type AgendamentoDetalhe = {
  id: string;
  iniciaEm: Date;
  duracaoMinutos: number;
  status: "agendado" | "confirmado" | "atendido" | "faltou" | "cancelado";
  tipo: "primeira_consulta" | "retorno" | "exame" | "avaliacao";
  motivo: string | null;
  pacienteId: string;
  pacienteNome: string;
  profissionalId: string;
  profissionalNome: string;
  profissionalEspecialidade: string;
  unidadeId: string;
  unidadeNome: string;
};

const selecao = {
  id: agendamentos.id,
  iniciaEm: agendamentos.iniciaEm,
  duracaoMinutos: agendamentos.duracaoMinutos,
  status: agendamentos.status,
  tipo: agendamentos.tipo,
  motivo: agendamentos.motivo,
  pacienteId: pacientes.id,
  pacienteNome: pacientes.nome,
  profissionalId: profissionais.id,
  profissionalNome: profissionais.nome,
  profissionalEspecialidade: profissionais.especialidade,
  unidadeId: unidades.id,
  unidadeNome: unidades.nome,
};

type Periodo = { inicio: Date; fim: Date };

async function buscarNoPeriodo(
  sessao: Sessao,
  periodo: Periodo,
  unidadeParam?: string | null,
): Promise<AgendamentoDetalhe[]> {
  const filtros = [
    eq(agendamentos.redeId, sessao.redeId),
    gte(agendamentos.iniciaEm, periodo.inicio),
    lt(agendamentos.iniciaEm, periodo.fim),
  ];

  const filtroPorUnidade = filtroUnidade(sessao, unidadeParam);
  if (filtroPorUnidade) filtros.push(filtroPorUnidade);

  if (sessao.perfil === "medico" && sessao.profissionalId) {
    filtros.push(eq(agendamentos.profissionalId, sessao.profissionalId));
  }

  return db
    .select(selecao)
    .from(agendamentos)
    .innerJoin(pacientes, eq(pacientes.id, agendamentos.pacienteId))
    .innerJoin(profissionais, eq(profissionais.id, agendamentos.profissionalId))
    .innerJoin(unidades, eq(unidades.id, agendamentos.unidadeId))
    .where(and(...filtros))
    .orderBy(asc(agendamentos.iniciaEm));
}

export async function agendaDoDia(
  sessao: Sessao,
  dia: string,
  unidadeParam?: string | null,
): Promise<AgendamentoDetalhe[]> {
  return buscarNoPeriodo(sessao, limitesDoDia(dia), unidadeParam);
}

export type AgendaSemana = {
  segunda: string;
  dias: { dia: string; rotuloSemana: string; itens: AgendamentoDetalhe[] }[];
  total: number;
};

export async function agendaDaSemana(
  sessao: Sessao,
  dia: string,
  unidadeParam?: string | null,
): Promise<AgendaSemana> {
  const segunda = segundaDaSemana(dia);
  const inicio = new Date(`${segunda}T00:00:00-03:00`);
  const fim = new Date(`${somarDias(segunda, 7)}T00:00:00-03:00`);
  const itens = await buscarNoPeriodo(sessao, { inicio, fim }, unidadeParam);

  const porDia = new Map<string, AgendamentoDetalhe[]>();
  for (const item of itens) {
    const chave = chaveDia(item.iniciaEm);
    const atual = porDia.get(chave) ?? [];
    atual.push(item);
    porDia.set(chave, atual);
  }

  const rotulos = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];
  const dias = Array.from({ length: 7 }, (_, indice) => {
    const chave = somarDias(segunda, indice);
    return {
      dia: chave,
      rotuloSemana: rotulos[indice],
      itens: porDia.get(chave) ?? [],
    };
  });

  return { segunda, dias, total: itens.length };
}

/** Próximo paciente do profissional: o que importa agora. */
export async function proximoPaciente(
  sessao: Sessao,
): Promise<AgendamentoDetalhe | null> {
  const agora = new Date();
  const itens = await buscarNoPeriodo(sessao, {
    inicio: new Date(agora.getTime() - 60 * 60 * 1000),
    fim: new Date(agora.getTime() + 1000 * 60 * 60 * 24 * 3),
  });
  return (
    itens.find((item) => item.status === "agendado" || item.status === "confirmado") ??
    itens[0] ??
    null
  );
}

/** Ocupação do dia: consultas agendadas ÷ vagas da equipe. */
export async function ocupacaoDoDia(
  sessao: Sessao,
  dia: string,
  unidadeParam?: string | null,
): Promise<{ consultas: number; vagas: number; ocupacao: number; faltas: number }> {
  const filtros = [eq(agendamentos.redeId, sessao.redeId)];
  const filtroPorUnidade = filtroUnidade(sessao, unidadeParam);
  if (filtroPorUnidade) filtros.push(filtroPorUnidade);
  if (sessao.perfil === "medico" && sessao.profissionalId) {
    filtros.push(eq(agendamentos.profissionalId, sessao.profissionalId));
  }

  const [resumo] = await db
    .select({
      consultas: sql<number>`count(*) filter (where ${agendamentos.status} in ('agendado','confirmado'))`,
      faltas: sql<number>`count(*) filter (where ${agendamentos.status} = 'faltou')`,
      vagas: sql<number>`greatest(count(*) * 2, 1)`,
    })
    .from(agendamentos)
    .where(
      and(
        ...filtros,
        gte(agendamentos.iniciaEm, limitesDoDia(dia).inicio),
        lt(agendamentos.iniciaEm, limitesDoDia(dia).fim),
      ),
    );

  const consultas = Number(resumo?.consultas ?? 0);
  const faltas = Number(resumo?.faltas ?? 0);
  const vagas = Math.max(consultas * 2, 1);
  return {
    consultas,
    faltas,
    vagas,
    ocupacao: Math.round((consultas / vagas) * 100),
  };
}
