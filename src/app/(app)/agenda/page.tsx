import Link from "next/link";
import { ChevronLeft, ChevronRight, CalendarDays, Clock } from "lucide-react";

import { ListaConsultas } from "@/components/agenda/lista-consultas";
import { NovoAgendamentoDialog } from "@/components/agenda/novo-agendamento-dialog";
import { CabecalhoPagina } from "@/components/app/page-header";
import { SeletorUnidade } from "@/components/app/seletor-unidade";
import { Segmentado } from "@/components/ui/segmentado";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Aviso, EstadoVazio } from "@/components/ui/feedback";
import { Badge } from "@/components/ui/badge";
import { agendaDaSemana, agendaDoDia } from "@/lib/data/agenda";
import { buscarProfissionais } from "@/lib/data/equipe";
import { buscarPacientes } from "@/lib/data/pacientes";
import { unidadesVisiveis } from "@/lib/data/escopo";
import { can } from "@/lib/permissions";
import {
  chaveDia,
  dataCurta,
  dataLonga,
  horaCurta,
  somarDias,
  tituloDoDia,
} from "@/lib/format";
import { exigirPermissao } from "@/lib/auth/server";

export const metadata = { title: "Agenda" };

export default async function AgendaPage({
  searchParams,
}: {
  searchParams: Promise<{ visao?: string; data?: string; unidade?: string; novo?: string }>;
}) {
  const sessao = await exigirPermissao("agenda.ver");
  const { visao = "dia", data, unidade, novo } = await searchParams;
  const vista = visao === "semana" ? "semana" : "dia";
  const dia = data && /^\d{4}-\d{2}-\d{2}$/.test(data) ? data : chaveDia();

  const [consultas, opcoesUnidade] = await Promise.all([
    agendaDoDia(sessao, dia, unidade),
    unidadesVisiveis(sessao),
  ]);

  const semana =
    vista === "semana" ? await agendaDaSemana(sessao, dia, unidade) : null;

  const podeAgendar = can(sessao, "agenda.criar");
  const podeConfirmar = can(sessao, "agenda.confirmar");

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

  const montarHref = (proxima: Partial<{ visao: string; data: string }>) => {
    const params = new URLSearchParams();
    params.set("visao", proxima.visao ?? vista);
    params.set("data", proxima.data ?? dia);
    if (unidade) params.set("unidade", unidade);
    return `/agenda?${params.toString()}`;
  };

  return (
    <>
      <CabecalhoPagina
        titulo="Agenda"
        descricao={
          sessao.perfil === "medico"
            ? "Só os seus horários, para você olhar rápido entre uma consulta e outra."
            : "Consultas da unidade por dia ou por semana."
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
              abrirAutomaticamente={novo === "1"}
            />
          ) : null
        }
        acoesSecundarias={
          <>
            <Segmentado
              ariaRotulo="Período da agenda"
              ativo={vista}
              segmentos={[
                { valor: "dia", rotulo: "Dia", href: montarHref({ visao: "dia" }) },
                {
                  valor: "semana",
                  rotulo: "Semana",
                  href: montarHref({ visao: "semana" }),
                },
              ]}
            />
            <div className="flex items-center gap-1">
              <Button asChild variant="ghost" size="icon" aria-label="Dia anterior">
                <Link
                  href={montarHref({
                    data:
                      vista === "semana"
                        ? somarDias(dia, -7)
                        : somarDias(dia, -1),
                  })}
                >
                  <ChevronLeft />
                </Link>
              </Button>
              <Button asChild variant="ghost" size="md">
                <Link href={montarHref({ data: chaveDia() })}>Hoje</Link>
              </Button>
              <Button asChild variant="ghost" size="icon" aria-label="Próximo dia">
                <Link
                  href={montarHref({
                    data: vista === "semana" ? somarDias(dia, 7) : somarDias(dia, 1),
                  })}
                >
                  <ChevronRight />
                </Link>
              </Button>
            </div>
            <SeletorUnidade
              unidades={opcoesUnidade}
              valor={unidade ?? opcoesUnidade[0]?.id ?? ""}
            />
          </>
        }
      />

      {sessao.perfil === "medico" ? (
        <Aviso tom="info">
          Você vê apenas os seus horários. Dados de contato do paciente ficam com a
          recepção.
        </Aviso>
      ) : null}

      {vista === "dia" ? (
        <Card>
          <CardHeader>
            <div>
              <CardTitle className="text-lg">
                {tituloDoDia(new Date(`${dia}T12:00:00Z`))}
              </CardTitle>
              <CardDescription>
                {dataLonga(new Date(`${dia}T12:00:00Z`))} · {consultas.length}{" "}
                consultas
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            <ListaConsultas
              itens={consultas}
              podeConfirmar={podeConfirmar}
              vazioTitulo="Nenhuma consulta neste dia"
              vazioDescricao="Escolha outro dia na setinha ou marque uma nova consulta para esta data."
            />
          </CardContent>
        </Card>
      ) : null}

      {semana ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {semana.dias.map((item) => {
            const hoje = item.dia === chaveDia();
            return (
              <Card
                key={item.dia}
                className={
                  hoje ? "bg-primary-soft/60 shadow-none" : undefined
                }
              >
                <CardHeader className="pb-3">
                  <div className="w-full">
                    <CardTitle className="flex items-center gap-2 text-sm">
                      {item.rotuloSemana.toUpperCase()} {dataCurta(item.dia)}
                      {hoje ? (
                        <Badge tom="destaque">hoje</Badge>
                      ) : null}
                    </CardTitle>
                    <CardDescription>
                      {item.itens.length === 0
                        ? "Sem consultas"
                        : `${item.itens.length} consultas`}
                    </CardDescription>
                  </div>
                </CardHeader>
                <CardContent className="pb-5">
                  {item.itens.length === 0 ? (
                    <p className="text-[13px] text-muted-foreground">
                      Dia livre. Bom para encaixes e retornos.
                    </p>
                  ) : (
                    <ul className="flex flex-col gap-2.5">
                      {item.itens.slice(0, 4).map((c) => (
                        <li key={c.id} className="flex items-start gap-2">
                          <Clock className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                          <span className="min-w-0 text-[13px] leading-snug">
                            <span className="font-medium">{horaCurta(c.iniciaEm)}</span>{" "}
                            <span className="text-muted-foreground">
                              {c.pacienteNome}
                            </span>
                          </span>
                        </li>
                      ))}
                      {item.itens.length > 4 ? (
                        <li>
                          <Link
                            href={`/agenda?visao=dia&data=${item.dia}${
                              unidade ? `&unidade=${unidade}` : ""
                            }`}
                            className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline"
                          >
                            Ver o dia completo
                            <ChevronRight className="size-3.5" />
                          </Link>
                        </li>
                      ) : null}
                    </ul>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : null}

      {vista === "dia" && consultas.length > 0 ? (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Lembrete do dia</CardTitle>
              <CardDescription>
                Confirme com quem ainda não respondeu — assim ninguém perde a
                viagem até a clínica.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              {consultas.filter((c) => c.status === "agendado").length} de{" "}
              {consultas.length} consultas ainda aguardam confirmação.
            </p>
          </CardContent>
        </Card>
      ) : null}

    </>
  );
}
