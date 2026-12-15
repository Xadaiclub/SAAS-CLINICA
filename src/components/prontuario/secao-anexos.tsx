import { FileText } from "lucide-react";

import { ExcluirAnexoDialog } from "@/components/prontuario/excluir-anexo-dialog";
import { EnviarAnexoDialog } from "@/components/prontuario/enviar-anexo-dialog";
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
import { anexosDoPaciente, anexoRemovivel } from "@/lib/data/prontuario";
import { dataCurta, horaCurta, tamanhoArquivo } from "@/lib/format";
import { can } from "@/lib/permissions";

type Props = {
  sessao: Sessao;
  pacienteId: string;
  /** Presente = apenas anexos vinculados a esta anotação (tela de atendimento). */
  anotacaoId?: string | null;
  rotulo?: string;
};

/** Card de anexos — spec §5.1 (atendimento) e §5.2 (ficha). */
export async function SecaoAnexos({
  sessao,
  pacienteId,
  anotacaoId = null,
  rotulo = "Anexos",
}: Props) {
  const todos = await anexosDoPaciente(sessao, pacienteId);
  const anexos = anotacaoId
    ? todos.filter((anexo) => anexo.anotacaoId === anotacaoId)
    : todos;
  const podeAnexar = can(sessao, "prontuario.anexar");

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>{rotulo}</CardTitle>
          <CardDescription>
            Documentos do paciente — PDF, JPG ou PNG até 10 MB.
          </CardDescription>
        </div>
        <div className="ml-auto">
          {podeAnexar ? (
            <EnviarAnexoDialog pacienteId={pacienteId} anotacaoId={anotacaoId} />
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="px-0 pb-0">
        {anexos.length === 0 ? (
          <EstadoVazio
            compacto
            titulo="Nenhum anexo"
            descricao="Exames, laudos e documentos digitalizados aparecem aqui."
          />
        ) : (
          <ul className="flex flex-col">
            {anexos.map((anexo) => (
              <li
                key={anexo.id}
                className="flex items-center gap-4 border-b border-divider px-6 py-4 last:border-b-0"
              >
                <FileText className="size-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {anexo.nomeOriginal}
                  </p>
                  <p className="text-[13px] text-muted-foreground">
                    {tamanhoArquivo(anexo.tamanhoBytes)} ·{" "}
                    {dataCurta(anexo.criadoEm)} {horaCurta(anexo.criadoEm)} ·{" "}
                    {anexo.autorNome}
                  </p>
                </div>
                <Button asChild variant="ghost" size="sm">
                  <a
                    href={`/api/prontuario/anexos/${anexo.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Abrir
                  </a>
                </Button>
                {anexoRemovivel(anexo, sessao.id) ? (
                  <ExcluirAnexoDialog
                    anexoId={anexo.id}
                    nomeOriginal={anexo.nomeOriginal}
                  />
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
