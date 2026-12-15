import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Paperclip, Stethoscope } from "lucide-react";

import { CabecalhoPagina } from "@/components/app/page-header";
import { SecaoAnexos } from "@/components/prontuario/secao-anexos";
import { SecaoDocumentos } from "@/components/prontuario/secao-documentos";
import { EditarFichaClinicaDialog } from "@/components/prontuario/editar-ficha-clinica-dialog";
import { EditarAnotacaoDialog } from "@/components/prontuario/editar-anotacao-dialog";
import { FichaClinicaCard } from "@/components/prontuario/ficha-clinica-card";
import { FormAnotacao } from "@/components/prontuario/form-anotacao";
import { NovaAnotacaoDialog } from "@/components/prontuario/nova-anotacao-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { exigirPermissao } from "@/lib/auth/server";
import { salvarAnotacao } from "@/lib/actions/prontuario";
import {
  anotacaoDaConsulta,
  anotacaoEditavel,
  buscarConsultaParaAtendimento,
  fichaClinicaDoPaciente,
} from "@/lib/data/prontuario";
import { can } from "@/lib/permissions";
import { dataLonga, horaCurta } from "@/lib/format";

export const metadata = { title: "Atendimento" };

const ROTULO_STATUS: Record<
  string,
  { rotulo: string; tom: "sucesso" | "destaque" | "neutro" }
> = {
  atendido: { rotulo: "Atendido", tom: "sucesso" },
  confirmado: { rotulo: "Confirmado", tom: "destaque" },
  agendado: { rotulo: "Agendado", tom: "neutro" },
};

export default async function AtendimentoPage({
  params,
}: {
  params: Promise<{ consultaId: string }>;
}) {
  // Barreira do prontuário: quem escreve é o médico. O middleware já garantiu
  // prontuario.ver na rota; aqui garantimos prontuario.anotar.
  const sessao = await exigirPermissao("prontuario.anotar");
  const { consultaId } = await params;

  const consulta = await buscarConsultaParaAtendimento(sessao, consultaId);
  if (!consulta) notFound();
  // Gate de status (spec §5.1, ruling do review): cancelada ou falta não
  // recebe anotação. `atendido` permanece acessível para editar dentro da
  // janela de 24h — sem isso a tela daria 404 logo após o primeiro salvamento.
  if (consulta.status === "cancelado" || consulta.status === "faltou") {
    notFound();
  }

  const anotacao = await anotacaoDaConsulta(sessao, consultaId);
  const ficha = await fichaClinicaDoPaciente(sessao, consulta.pacienteId);
  const podeEditarFicha = can(sessao, "prontuario.ficha_editar");
  const status = ROTULO_STATUS[consulta.status] ?? ROTULO_STATUS.agendado;
  const podeEditarAnotacao = anotacaoEditavel(anotacao, sessao.id);

  return (
    <>
      <CabecalhoPagina
        titulo={consulta.pacienteNome}
        descricao={`${consulta.unidadeNome} · ${consulta.profissionalNome}`}
        acoesSecundarias={
          <Button asChild variant="ghost" size="md">
            <Link href="/agenda">
              <ArrowLeft />
              Voltar para a agenda
            </Link>
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2">
              <Stethoscope className="size-5 text-primary" />
              Consulta
            </CardTitle>
            <CardDescription>
              {dataLonga(consulta.iniciaEm)} · {horaCurta(consulta.iniciaEm)} ·{" "}
              {consulta.duracaoMinutos} min ·{" "}
              {consulta.motivo ?? "Consulta de rotina"}
            </CardDescription>
          </div>
          <Badge tom={status.tom}>{status.rotulo}</Badge>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>
              {anotacao ? "Anotação do atendimento" : "Registrar atendimento"}
            </CardTitle>
            <CardDescription>
              {anotacao
                ? "Você pode ajustar por 24 horas depois de salvar; cada alteração guarda a versão anterior."
                : "A consulta é registrada como atendida quando você salva a anotação."}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {anotacao ? (
            <div className="flex flex-col gap-4">
              <dl className="grid gap-4 sm:grid-cols-3">
                <div>
                  <dt className="text-[12px] tracking-[0.04em] text-muted-foreground uppercase">
                    Queixa principal
                  </dt>
                  <dd className="mt-0.5 whitespace-pre-line text-sm">
                    {anotacao.queixa || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[12px] tracking-[0.04em] text-muted-foreground uppercase">
                    Observação do exame
                  </dt>
                  <dd className="mt-0.5 whitespace-pre-line text-sm">
                    {anotacao.observacao || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[12px] tracking-[0.04em] text-muted-foreground uppercase">
                    Conduta
                  </dt>
                  <dd className="mt-0.5 whitespace-pre-line text-sm">
                    {anotacao.conduta || "—"}
                  </dd>
                </div>
              </dl>
              {podeEditarAnotacao ? (
                <div>
                  <EditarAnotacaoDialog
                    anotacaoId={anotacao.id}
                    queixa={anotacao.queixa}
                    observacao={anotacao.observacao}
                    conduta={anotacao.conduta}
                  />
                </div>
              ) : (
                <div>
                  <NovaAnotacaoDialog
                    pacienteId={consulta.pacienteId}
                    consultaId={consulta.id}
                    rotuloBotao="Nova anotação (correção)"
                  />
                </div>
              )}
            </div>
          ) : (
            <FormAnotacao
              acao={salvarAnotacao}
              pacienteId={consulta.pacienteId}
              consultaId={consulta.id}
            />
          )}
        </CardContent>
      </Card>

      {ficha ? (
        <FichaClinicaCard
          ficha={ficha}
          acaoEditar={
            podeEditarFicha ? (
              <EditarFichaClinicaDialog
                pacienteId={consulta.pacienteId}
                ficha={ficha}
              />
            ) : null
          }
        />
      ) : null}

      {anotacao ? (
        <SecaoAnexos
          sessao={sessao}
          pacienteId={consulta.pacienteId}
          anotacaoId={anotacao.id}
          rotulo="Anexos do atendimento"
        />
      ) : (
        <Card>
          <CardContent className="flex items-center gap-3 py-6">
            <Paperclip className="size-5 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Salve a anotação do atendimento para anexar documentos a ele.
            </p>
          </CardContent>
        </Card>
      )}

      <SecaoDocumentos
        sessao={sessao}
        pacienteId={consulta.pacienteId}
        consultaId={consulta.id}
        rotulo="Receitas e atestados do atendimento"
      />
    </>
  );
}
