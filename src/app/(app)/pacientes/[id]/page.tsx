import Link from "next/link";
import { notFound } from "next/navigation";
import { DoorOpen, Phone, ShieldCheck } from "lucide-react";

import { NovoAgendamentoDialog } from "@/components/agenda/novo-agendamento-dialog";
import { CabecalhoPagina } from "@/components/app/page-header";
import { RevelarContato } from "@/components/app/revelar-contato";
import { EditarFichaClinicaDialog } from "@/components/prontuario/editar-ficha-clinica-dialog";
import { FichaClinicaCard } from "@/components/prontuario/ficha-clinica-card";
import { SecaoProntuario } from "@/components/prontuario/secao-prontuario";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Aviso, EstadoVazio } from "@/components/ui/feedback";
import { buscarProfissionais } from "@/lib/data/equipe";
import {
  consultaAtendivelHoje,
  fichaClinicaDoPaciente,
  podeVerProntuarioPaciente,
} from "@/lib/data/prontuario";
import { consultasDoPaciente, buscarPacientePorId } from "@/lib/data/pacientes";
import { unidadesVisiveis } from "@/lib/data/escopo";
import { can } from "@/lib/permissions";
import {
  cpfCompleto,
  dataCompleta,
  dataCurta,
  dataLonga,
  horaCurta,
  idade,
  mascaraCpf,
  mascaraEmail,
  mascaraTelefone,
  statusAgendamentoRotulo,
  telefoneCompleto,
} from "@/lib/format";
import { exigirPermissao } from "@/lib/auth/server";

export const metadata = { title: "Ficha do paciente" };

export default async function PacienteDetalhePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const sessao = await exigirPermissao("pacientes.ver");
  const { id } = await params;

  const paciente = await buscarPacientePorId(sessao, id);
  if (!paciente) notFound();

  const podeVerContato = can(sessao, "pacientes.ver_contato");
  const podeVerHistorico = can(sessao, "pacientes.ver_historico");
  const podeVerProntuario =
    can(sessao, "prontuario.ver") &&
    (await podeVerProntuarioPaciente(sessao, paciente.id));
  const podeAgendar = can(sessao, "agenda.criar");
  const podeAnotar = can(sessao, "prontuario.anotar");
  const podeEditarFicha = can(sessao, "prontuario.ficha_editar");
  const ficha = podeVerProntuario
    ? await fichaClinicaDoPaciente(sessao, paciente.id)
    : null;
  const consultaHoje = podeAnotar
    ? await consultaAtendivelHoje(sessao, paciente.id)
    : null;

  // M3 (revisão): data de nascimento exata volta ao header, para todos os
  // perfis — identificação do paciente é metadado, não dado de contato.
  // Truque T12:00:00Z: string YYYY-MM-DD não pode virar Date solta (fuso -03:00).
  const nascimento = paciente.dataNascimento
    ? `nasc. ${dataCompleta(
        new Date(`${paciente.dataNascimento.slice(0, 10)}T12:00:00Z`),
      )}`
    : null;
  const detalhesCabecalho = [
    paciente.unidadeNome,
    paciente.convenio ?? "Particular",
    nascimento ? `${idade(paciente.dataNascimento)} · ${nascimento}` : null,
    podeVerContato ? null : `CPF ${mascaraCpf(paciente.cpf)}`,
    `no cadastro desde ${dataCurta(paciente.criadoEm)}`,
  ]
    .filter((valor): valor is string => valor !== null)
    .join(" · ");

  const [{ futuras, passadas }, opcoesUnidade, opcoesProfissionais] =
    await Promise.all([
      consultasDoPaciente(sessao, id),
      unidadesVisiveis(sessao),
      podeAgendar ? buscarProfissionais(sessao, paciente.unidadeId) : [],
    ]);

  return (
    <>
      <CabecalhoPagina
        titulo={paciente.nome}
        descricao={detalhesCabecalho}
        acaoPrimaria={
          consultaHoje ? (
            <Button asChild variant="primary" size="md">
              <Link href={`/atendimento/${consultaHoje.id}`}>
                <DoorOpen />
                Iniciar atendimento
              </Link>
            </Button>
          ) : podeAgendar ? (
            <NovoAgendamentoDialog
              rotulo="Agendar retorno"
              pacientes={[{ id: paciente.id, nome: paciente.nome }]}
              profissionais={opcoesProfissionais.map((p) => ({
                id: p.id,
                nome: p.nome,
                complemento: p.especialidade,
              }))}
              unidades={opcoesUnidade}
              unidadeFixa={paciente.unidadeId}
              pacienteInicial={paciente.id}
            />
          ) : null
        }
        acoesSecundarias={
          <Button asChild variant="ghost" size="md">
            <Link href="/pacientes">Voltar para a lista</Link>
          </Button>
        }
      />

      {!podeVerContato ? (
        <Aviso tom="info">
          Contatos completos ficam com a recepção e o gestor da unidade. Aqui você
          acompanha as consultas, sem dado de contato.
        </Aviso>
      ) : null}

      {ficha ? (
        <FichaClinicaCard
          ficha={ficha}
          acaoEditar={
            podeEditarFicha ? (
              <EditarFichaClinicaDialog pacienteId={paciente.id} ficha={ficha} />
            ) : null
          }
        />
      ) : null}

      {podeVerContato ? (
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Dados de contato</CardTitle>
            <CardDescription>
              Mascarados por padrão. Toque em revelar só quando for ligar.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <p className="text-[12px] tracking-[0.04em] text-muted-foreground uppercase">
                CPF
              </p>
              <p className="mt-0.5 text-sm font-medium">{mascaraCpf(paciente.cpf)}</p>
            </div>

            <div>
              <p className="text-[12px] tracking-[0.04em] text-muted-foreground uppercase">
                Data de nascimento
              </p>
              <p className="mt-0.5 text-sm font-medium">
                {paciente.dataNascimento
                  ? dataLonga(new Date(`${paciente.dataNascimento.slice(0, 10)}T12:00:00Z`))
                  : "—"}
              </p>
            </div>

            {podeVerContato && paciente.telefone ? (
              <RevelarContato
                rotulo="Telefone"
                valor={telefoneCompleto(paciente.telefone)}
                mascarado={mascaraTelefone(paciente.telefone)}
              />
            ) : null}

            {podeVerContato && paciente.email ? (
              <div>
                <p className="text-[12px] tracking-[0.04em] text-muted-foreground uppercase">
                  E-mail
                </p>
                <p className="mt-0.5 text-sm font-medium">
                  {mascaraEmail(paciente.email)}
                </p>
              </div>
            ) : null}
          </div>

          {podeVerContato ? (
            <div className="mt-6">
              <Button
                asChild
                variant="secondary"
                size="md"
                className="text-primary"
              >
                <a href={`tel:+55${(paciente.telefone ?? "").replace(/\D/g, "")}`}>
                  <Phone />
                  Ligar para o paciente
                </a>
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>
      ) : null}

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Consultas marcadas</CardTitle>
            <CardDescription>
              {futuras.length === 0
                ? "Nenhuma consulta marcada para este paciente."
                : `${futuras.length} consulta(s) à frente.`}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          {futuras.length === 0 ? (
            <EstadoVazio
              titulo="Nenhuma consulta marcada"
              descricao="Quando marcar a próxima visita, ela aparece aqui automaticamente."
            />
          ) : (
            <ul className="flex flex-col">
              {futuras.map((c) => (
                <li
                  key={c.id}
                  className="flex flex-col gap-1 border-b border-divider px-6 py-4 sm:flex-row sm:items-center sm:gap-4"
                >
                  <p className="text-sm font-medium sm:w-32 sm:shrink-0">
                    {dataCurta(c.iniciaEm)} · {horaCurta(c.iniciaEm)}
                  </p>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">{c.profissionalNome}</p>
                    <p className="text-[13px] text-muted-foreground">{c.especialidade}</p>
                  </div>
                  <Badge
                    className="shrink-0 self-start sm:self-auto"
                    tom={c.status === "confirmado"
                      ? "sucesso"
                      : c.status === "atendido"
                        ? "neutro"
                        : "destaque"}
                  >
                    {statusAgendamentoRotulo(c.status)}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {podeVerHistorico ? (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Histórico de consultas</CardTitle>
              <CardDescription>
                Só o essencial de cada visita: data, profissional e se compareceu.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {passadas.length === 0 ? (
              <EstadoVazio
                titulo="Nenhuma consulta anterior"
                descricao="O histórico começa a se montar depois da primeira consulta."
              />
            ) : (
              <ul className="flex flex-col">
                {passadas.map((c) => (
                  <li
                    key={c.id}
                    className="flex flex-col gap-1 border-b border-divider px-6 py-4 sm:flex-row sm:items-center sm:gap-4"
                  >
                    <p className="text-sm font-medium sm:w-28 sm:shrink-0">
                      {dataCurta(c.iniciaEm)}
                    </p>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm">{c.profissionalNome}</p>
                      <p className="text-[13px] text-muted-foreground">
                        {c.especialidade}
                      </p>
                    </div>
                    <Badge
                      className="shrink-0 self-start sm:self-auto"
                      tom={
                        c.status === "faltou"
                          ? "alerta"
                          : c.status === "atendido"
                            ? "sucesso"
                            : "neutro"
                      }
                    >
                      {c.status === "faltou"
                        ? "Não compareceu"
                        : c.status === "atendido"
                          ? "Compareceu"
                          : "Cancelado"}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="flex items-center gap-3 py-6">
            <ShieldCheck className="size-5 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Histórico clínico é restrito ao profissional responsável e ao gestor da
              unidade.
            </p>
          </CardContent>
        </Card>
      )}

      {podeVerProntuario ? (
        <SecaoProntuario sessao={sessao} pacienteId={paciente.id} />
      ) : null}

      <div className="flex flex-wrap gap-3">
        <Button asChild variant="ghost" size="md">
          <Link href={`/agenda?unidade=${paciente.unidadeId}`}>
            Ver agenda da unidade
          </Link>
        </Button>
      </div>
    </>
  );
}
