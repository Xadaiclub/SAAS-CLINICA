import Link from "next/link";
import {
  ArrowUpRight,
  CalendarCheck,
  ClipboardList,
  DoorOpen,
  Stethoscope,
  Users,
} from "lucide-react";

import { ListaConsultas } from "@/components/agenda/lista-consultas";
import { NovoAgendamentoDialog } from "@/components/agenda/novo-agendamento-dialog";
import { CabecalhoPagina, Indicador } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Aviso, EstadoVazio } from "@/components/ui/feedback";
import { agendaDoDia } from "@/lib/data/agenda";
import { buscarProfissionais } from "@/lib/data/equipe";
import { listarUnidades, resumoDoPainel } from "@/lib/data/estrutura";
import { buscarPacientes } from "@/lib/data/pacientes";
import { unidadesVisiveis } from "@/lib/data/escopo";

import {
  can,
  PERFIL_DESCRICAO,
  PERFIL_ROTULO,
} from "@/lib/permissions";
import {
  chaveDia,
  horaCurta,
  saudacaoPorHorario,
  tituloDoDia,
} from "@/lib/format";
import { exigirPermissao } from "@/lib/auth/server";

export const metadata = { title: "Início" };

export default async function InicioPage({
  searchParams,
}: {
  searchParams: Promise<{ unidade?: string }>;
}) {
  const sessao = await exigirPermissao("inicio.ver");
  const { unidade } = await searchParams;
  const dia = chaveDia();

  const [resumo, consultas, listaUnidades, opcoesUnidade] = await Promise.all([
    resumoDoPainel(sessao, unidade),
    agendaDoDia(sessao, dia, unidade),
    sessao.perfil === "admin_rede" ? listarUnidades(sessao.redeId) : [],
    unidadesVisiveis(sessao),
  ]);

  const podeAgendar = can(sessao, "agenda.criar");
  // "Próximo paciente": primeira consulta pendente do dia (agendada ou
  // confirmada) — nunca cancelada/faltou/atendida. Ruling do review (Fase 1):
  // o botão de atendimento não pode apontar para atendimento que não ocorreu.
  const pendentes =
    sessao.perfil === "medico"
      ? consultas.filter(
          (c) => c.status === "agendado" || c.status === "confirmado",
        )
      : [];
  const proximo = pendentes.length > 0 ? pendentes[0] : null;
  const proximoDepois = pendentes.length > 1 ? pendentes[1] : null;

  const opcoesPacientes = podeAgendar
    ? (await buscarPacientes(sessao, { unidadeParam: unidade, limite: 200 })).map(
        (p) => ({ id: p.id, nome: p.nome }),
      )
    : [];
  const opcoesProfissionais = podeAgendar
    ? (await buscarProfissionais(sessao, unidade)).map((p) => ({
        id: p.id,
        nome: p.nome,
        complemento: p.especialidade,
      }))
    : [];

  return (
    <>
      <CabecalhoPagina
        titulo={`${saudacaoPorHorario()}, ${sessao.nome.split(" ")[0]}`}
        descricao={
          sessao.perfil === "admin_rede"
            ? `${tituloDoDia(new Date())} · rede inteira, ${opcoesUnidade.length} unidades`
            : sessao.unidadeNome
              ? `${tituloDoDia(new Date())} · ${sessao.unidadeNome}`
              : tituloDoDia(new Date())
        }
        acaoPrimaria={
          podeAgendar ? (
            <NovoAgendamentoDialog
              pacientes={opcoesPacientes}
              profissionais={opcoesProfissionais}
              unidades={opcoesUnidade}
              unidadeFixa={
                sessao.perfil === "admin_rede"
                  ? (unidade ?? opcoesUnidade[0]?.id ?? null)
                  : sessao.unidadeId
              }
            />
          ) : null
        }
      />

      {/* ---------------- Admin da rede: visão de todas as unidades ---------------- */}
      {sessao.perfil === "admin_rede" ? (
        <>
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Como está a rede hoje</CardTitle>
                <CardDescription>
                  Números consolidados das unidades. Sem detalhe clínico — isso
                  fica com quem cuida do paciente.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-6 sm:grid-cols-3">
                <Indicador
                  rotulo="Consultas de hoje"
                  valor={String(resumo.consultasHoje)}
                  observacao="agenda consolidada"
                />
                <Indicador
                  rotulo="Pacientes no cadastro"
                  valor={String(resumo.pacientesAtivos)}
                  observacao="todas as unidades"
                />
                <Indicador
                  rotulo="Profissionais ativos"
                  valor={String(resumo.profissionaisAtivos)}
                  observacao="equipe clínica"
                />
              </div>
            </CardContent>
            <CardFooter className="pt-0">
              <Button asChild variant="secondary" size="md">
                <Link href="/unidades">Ver todas as unidades</Link>
              </Button>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Unidades</CardTitle>
                <CardDescription>
                  Movimento de hoje em cada unidade da rede.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="px-0 pb-0">
              <ul className="flex flex-col">
                {listaUnidades.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center gap-4 border-b border-divider px-6 py-4 last:border-b-0"
                  >
                    <span className="flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
                      <ClipboardList className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{item.nome}</p>
                      <p className="text-[13px] text-muted-foreground">
                        {item.cidade}/{item.uf} · {item.profissionais} profissionais
                      </p>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {item.consultasHoje} consultas hoje
                    </p>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </>
      ) : null}

      {/* ---------------- Profissional: só o que importa agora ---------------- */}
      {sessao.perfil === "medico" ? (
        <>
          {proximo ? (
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Próximo paciente</CardTitle>
                  <CardDescription>
                    Começa às {horaCurta(proximo.iniciaEm)} · {proximo.duracaoMinutos} min
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-xl font-semibold tracking-[-0.01em]">
                  {proximo.pacienteNome}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {proximo.motivo ?? "Consulta de rotina"}
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <Button asChild variant="primary" size="lg">
                    <Link href={`/atendimento/${proximo.id}`}>
                      <DoorOpen />
                      Iniciar atendimento
                    </Link>
                  </Button>
                  <span className="text-[13px] text-muted-foreground">
                    Abre a tela de atendimento para registrar a consulta.
                  </span>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <EstadoVazio
                icone={Stethoscope}
                titulo="Nenhuma consulta pendente agora"
                descricao="Sua agenda está livre neste momento. Bom momento para revisar os retornos da semana."
                acao={
                  <Button asChild variant="secondary" size="md">
                    <Link href="/agenda">Abrir minha agenda</Link>
                  </Button>
                }
              />
            </Card>
          )}

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Agenda de hoje</CardTitle>
                <CardDescription>
                  {tituloDoDia(new Date())} · {consultas.length} consultas
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="px-0 pb-0">
              <ListaConsultas itens={consultas} />
            </CardContent>
          </Card>
        </>
      ) : null}

      {/* ---------------- Recepção e gestor: agenda da unidade ---------------- */}
      {sessao.perfil === "recepcao" || sessao.perfil === "gestor_unidade" ? (
        <>
          <Card id="indicadores">
            <CardHeader>
              <div>
                <CardTitle>Indicadores da unidade</CardTitle>
                <CardDescription>
                  {PERFIL_DESCRICAO[sessao.perfil]}
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                <Indicador
                  rotulo="Consultas hoje"
                  valor={String(resumo.consultasHoje)}
                  observacao="agenda do dia"
                />
                <Indicador
                  rotulo="Ocupação do dia"
                  valor={`${resumo.ocupacao}%`}
                  observacao="sobre as vagas da equipe"
                  tom={resumo.ocupacao >= 70 ? "sucesso" : "alerta"}
                />
                <Indicador
                  rotulo="Faltas na semana"
                  valor={String(resumo.faltasSemana)}
                  observacao="pacientes que não compareceram"
                  tom={resumo.faltasSemana > 3 ? "alerta" : "neutro"}
                />
                <Indicador
                  rotulo="Próximos 7 dias"
                  valor={String(resumo.consultasFuturas)}
                  observacao="consultas já marcadas"
                />
              </div>
            </CardContent>
            <CardFooter className="pt-0">
              <Button asChild variant="secondary" size="md">
                <Link href="/agenda">
                  Abrir agenda da unidade
                  <ArrowUpRight />
                </Link>
              </Button>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Agenda de hoje</CardTitle>
                <CardDescription>
                  {consultas.length > 0
                    ? `${consultas.length} consultas · ${horaCurta(consultas[0].iniciaEm)} começa o dia`
                    : "Nada marcado até agora"}
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="px-0 pb-0">
              <ListaConsultas
                itens={consultas}
                podeConfirmar={can(sessao, "agenda.confirmar")}
                vazioTitulo="Nenhuma consulta hoje"
                vazioDescricao="Aproveite para ligar para os pacientes com retorno pendente."
              />
            </CardContent>
            <CardFooter className="pt-0">
              <Button asChild variant="ghost" size="md">
                <Link href="/agenda">Ver semana inteira</Link>
              </Button>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Fila de confirmação</CardTitle>
                <CardDescription>
                  Consultas de hoje que ainda não foram confirmadas por telefone.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="px-0 pb-0">
              {consultas.filter((c) => c.status === "agendado").length === 0 ? (
                <EstadoVazio
                  icone={CalendarCheck}
                  titulo="Tudo confirmado"
                  descricao="Todos os pacientes de hoje já confirmaram. Dia tranquilo."
                />
              ) : (
                <ListaConsultas
                  itens={consultas.filter((c) => c.status === "agendado")}
                  podeConfirmar
                  vazioTitulo="Tudo confirmado"
                  vazioDescricao="Todos os pacientes de hoje já confirmaram."
                />
              )}
            </CardContent>
          </Card>
        </>
      ) : null}

      <Aviso tom="info">
        Você entrou como {PERFIL_ROTULO[sessao.perfil]} — o menu e as ações foram
        ajustados para esse papel.
      </Aviso>
    </>
  );
}
