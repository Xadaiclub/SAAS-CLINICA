import { GerarAtestadoDialog } from "@/components/prontuario/gerar-atestado-dialog";
import { GerarReceitaDialog } from "@/components/prontuario/gerar-receita-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EstadoVazio } from "@/components/ui/feedback";
import type { Sessao } from "@/lib/auth/server";
import {
  documentosDoPaciente,
  lerConteudoAtestado,
  lerConteudoReceita,
  type DocumentoProntuario,
} from "@/lib/data/prontuario";
import { dataCurta, horaCurta } from "@/lib/format";
import { can } from "@/lib/permissions";

type Props = {
  sessao: Sessao;
  pacienteId: string;
  /** Presente = apenas documentos desta consulta (tela de atendimento). */
  consultaId?: string | null;
  rotulo?: string;
};

function resumoDoDocumento(documento: DocumentoProntuario): string {
  if (documento.tipo === "receita") {
    const receita = lerConteudoReceita(documento.conteudo);
    if (!receita) return "Receita (conteúdo não interpretado)";
    const primeiro = receita.itens[0]?.medicamento ?? "";
    const restantes = receita.itens.length - 1;
    return restantes > 0
      ? `${primeiro} + ${restantes} outro(s) item(ns)`
      : primeiro;
  }
  const atestado = lerConteudoAtestado(documento.conteudo);
  if (!atestado) return "Atestado (conteúdo não interpretado)";
  const dias = atestado.dias === 1 ? "1 dia" : `${atestado.dias} dias`;
  return `${dias} a partir de ${dataCurta(
    new Date(`${atestado.inicio}T12:00:00Z`),
  )}`;
}

/** Receitas e atestados — spec §5.2 (ficha) e §5.1 (atendimento). */
export async function SecaoDocumentos({
  sessao,
  pacienteId,
  consultaId = null,
  rotulo = "Receitas e atestados",
}: Props) {
  const todos = await documentosDoPaciente(sessao, pacienteId);
  const documentos = consultaId
    ? todos.filter((documento) => documento.consultaId === consultaId)
    : todos;
  const podeGerar = can(sessao, "prontuario.documentar");

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>{rotulo}</CardTitle>
          <CardDescription>
            Documentos gerados no app e prontos para impressão.
          </CardDescription>
        </div>
        {podeGerar ? (
          <div className="ml-auto flex flex-wrap gap-2">
            <GerarReceitaDialog
              pacienteId={pacienteId}
              consultaId={consultaId}
            />
            <GerarAtestadoDialog
              pacienteId={pacienteId}
              consultaId={consultaId}
            />
          </div>
        ) : null}
      </CardHeader>
      <CardContent className="px-0 pb-0">
        {documentos.length === 0 ? (
          <EstadoVazio
            compacto
            titulo="Nenhum documento"
            descricao="Receitas e atestados gerados pelo médico aparecem aqui."
          />
        ) : (
          <ul className="flex flex-col">
            {documentos.map((documento) => (
              <li
                key={documento.id}
                className="flex flex-col gap-1 border-b border-divider px-6 py-4 sm:flex-row sm:items-center sm:gap-4"
              >
                <Badge
                  className="shrink-0 self-start sm:self-auto"
                  tom={documento.tipo === "receita" ? "destaque" : "info"}
                >
                  {documento.tipo === "receita" ? "Receita" : "Atestado"}
                </Badge>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium sm:truncate">
                    {resumoDoDocumento(documento)}
                  </p>
                  <p className="text-[13px] text-muted-foreground">
                    {dataCurta(documento.criadoEm)}{" "}
                    {horaCurta(documento.criadoEm)} · {documento.autorNome}
                  </p>
                </div>
                <Button asChild variant="ghost" size="sm" className="self-start sm:self-auto">
                  <a
                    href={`/prontuario/documentos/${documento.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Abrir
                  </a>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
