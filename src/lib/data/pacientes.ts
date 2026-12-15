import { and, asc, count, eq, gte, ilike, inArray, lt, or, sql } from "drizzle-orm";

import { db } from "@/db";
import { agendamentos, pacientes, profissionais, unidades } from "@/db/schema";
import type { Sessao } from "@/lib/auth/server";

export type PacienteLista = {
  id: string;
  nome: string;
  cpf: string | null;
  telefone: string | null;
  email: string | null;
  convenio: string | null;
  unidadeNome: string;
};

export async function buscarPacientes(
  sessao: Sessao,
  {
    busca,
    unidadeParam,
    limite = 12,
    deslocamento = 0,
  }: { busca?: string; unidadeParam?: string | null; limite?: number; deslocamento?: number },
): Promise<PacienteLista[]> {
  const filtros = [eq(pacientes.redeId, sessao.redeId)];

  if (sessao.perfil === "admin_rede") {
    if (unidadeParam) filtros.push(eq(pacientes.unidadeId, unidadeParam));
  } else if (sessao.unidadeId) {
    filtros.push(eq(pacientes.unidadeId, sessao.unidadeId));
  }

  // LGPD: o profissional vê só os pacientes que atende. Sem vínculo de
  // profissional no cadastro → vê NINGUÉM (e nunca "" como uuid, que derruba
  // a query com "invalid input syntax for type uuid").
  if (sessao.perfil === "medico") {
    if (!sessao.profissionalId) return [];
    filtros.push(
      inArray(
        pacientes.id,
        db
          .select({ id: agendamentos.pacienteId })
          .from(agendamentos)
          .where(eq(agendamentos.profissionalId, sessao.profissionalId)),
      ),
    );
  }

  const termo = busca?.trim();
  if (termo) {
    const digitos = termo.replace(/\D/g, "");
    const condicoes = [ilike(pacientes.nome, `%${termo}%`)];
    if (digitos.length >= 3) condicoes.push(ilike(pacientes.cpf, `%${digitos}%`));
    const combinado = or(...condicoes);
    if (combinado) filtros.push(combinado);
  }

  return db
    .select({
      id: pacientes.id,
      nome: pacientes.nome,
      cpf: pacientes.cpf,
      telefone: pacientes.telefone,
      email: pacientes.email,
      convenio: pacientes.convenio,
      unidadeNome: unidades.nome,
    })
    .from(pacientes)
    .innerJoin(unidades, eq(unidades.id, pacientes.unidadeId))
    .where(and(...filtros))
    .orderBy(asc(pacientes.nome))
    .limit(limite)
    .offset(deslocamento);
}

export async function contarPacientes(
  sessao: Sessao,
  unidadeParam?: string | null,
): Promise<number> {
  const filtros = [eq(pacientes.redeId, sessao.redeId)];
  if (sessao.perfil === "admin_rede") {
    if (unidadeParam) filtros.push(eq(pacientes.unidadeId, unidadeParam));
  } else if (sessao.unidadeId) {
    filtros.push(eq(pacientes.unidadeId, sessao.unidadeId));
  }
  const [linha] = await db
    .select({ total: count() })
    .from(pacientes)
    .where(and(...filtros));
  return Number(linha?.total ?? 0);
}

export async function buscarPacientePorId(sessao: Sessao, id: string) {
  const [linha] = await db
    .select({
      id: pacientes.id,
      nome: pacientes.nome,
      cpf: pacientes.cpf,
      telefone: pacientes.telefone,
      email: pacientes.email,
      dataNascimento: pacientes.dataNascimento,
      convenio: pacientes.convenio,
      unidadeId: pacientes.unidadeId,
      unidadeNome: unidades.nome,
      criadoEm: pacientes.criadoEm,
    })
    .from(pacientes)
    .innerJoin(unidades, eq(unidades.id, pacientes.unidadeId))
    .where(
      and(
        eq(pacientes.id, id),
        eq(pacientes.redeId, sessao.redeId),
        sessao.perfil !== "admin_rede" && sessao.unidadeId
          ? eq(pacientes.unidadeId, sessao.unidadeId)
          : sql`true`,
      ),
    )
    .limit(1);
  return linha ?? null;
}

export type ConsultaDoPaciente = {
  id: string;
  iniciaEm: Date;
  status: string;
  tipo: string;
  profissionalNome: string;
  especialidade: string;
};

export async function consultasDoPaciente(
  sessao: Sessao,
  pacienteId: string,
): Promise<{ futuras: ConsultaDoPaciente[]; passadas: ConsultaDoPaciente[] }> {
  const agora = new Date();
  const linhas = await db
    .select({
      id: agendamentos.id,
      iniciaEm: agendamentos.iniciaEm,
      status: agendamentos.status,
      tipo: agendamentos.tipo,
      profissionalNome: profissionais.nome,
      especialidade: profissionais.especialidade,
    })
    .from(agendamentos)
    .innerJoin(
      profissionais,
      eq(profissionais.id, agendamentos.profissionalId),
    )
    .where(
      and(
        eq(agendamentos.redeId, sessao.redeId),
        eq(agendamentos.pacienteId, pacienteId),
        sessao.perfil === "medico" && sessao.profissionalId
          ? eq(agendamentos.profissionalId, sessao.profissionalId)
          : sql`true`,
      ),
    )
    .orderBy(asc(agendamentos.iniciaEm));

  return {
    futuras: linhas.filter(
      (l) => l.iniciaEm.getTime() >= agora.getTime() && l.status !== "cancelado",
    ),
    passadas: linhas.filter(
      (l) => l.iniciaEm.getTime() < agora.getTime() && l.status !== "cancelado",
    ),
  };
}

/** Contagem de consultas nos últimos 7 dias — usado nas métricas simples. */
export async function consultasNosUltimosDias(
  sessao: Sessao,
  dias = 7,
): Promise<number> {
  const limite = new Date();
  limite.setDate(limite.getDate() + dias);
  const filtros = [
    eq(agendamentos.redeId, sessao.redeId),
    gte(agendamentos.iniciaEm, new Date()),
    lt(agendamentos.iniciaEm, limite),
  ];
  if (sessao.perfil !== "admin_rede" && sessao.unidadeId) {
    filtros.push(eq(agendamentos.unidadeId, sessao.unidadeId));
  }
  if (sessao.perfil === "medico" && sessao.profissionalId) {
    filtros.push(eq(agendamentos.profissionalId, sessao.profissionalId));
  }
  const [linha] = await db
    .select({ total: count() })
    .from(agendamentos)
    .where(and(...filtros));
  return Number(linha?.total ?? 0);
}
