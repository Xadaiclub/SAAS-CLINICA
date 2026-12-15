import { SecaoAnexos } from "@/components/prontuario/secao-anexos";
import { SecaoDocumentos } from "@/components/prontuario/secao-documentos";
import { NovaAnotacaoDialog } from "@/components/prontuario/nova-anotacao-dialog";
import { AnotacaoCard } from "@/components/prontuario/anotacao-card";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EstadoVazio } from "@/components/ui/feedback";
import { can } from "@/lib/permissions";
import type { Sessao } from "@/lib/auth/server";
import {
  anotacoesDoPaciente,
  versoesDasAnotacoes,
} from "@/lib/data/prontuario";

export async function SecaoProntuario({
  sessao,
  pacienteId,
}: {
  sessao: Sessao;
  pacienteId: string;
}) {
  const anotacoes = await anotacoesDoPaciente(sessao, pacienteId);
  const versoes = await versoesDasAnotacoes(
    sessao,
    anotacoes.map((a) => a.id),
  );
  const podeAnotar = can(sessao, "prontuario.anotar");

  return (
    <>
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Prontuário</CardTitle>
            <CardDescription>
              Anotações clínicas com histórico de versões. Editável pelo autor
              por 24 horas.
            </CardDescription>
          </div>
          <div className="ml-auto">
            {podeAnotar ? <NovaAnotacaoDialog pacienteId={pacienteId} /> : null}
          </div>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          {anotacoes.length === 0 ? (
            <EstadoVazio
              titulo="Nenhuma anotação ainda"
              descricao="As anotações aparecem aqui quando o atendimento é registrado."
            />
          ) : (
            <ul className="flex flex-col">
              {anotacoes.map((anotacao) => (
                <AnotacaoCard
                  key={anotacao.id}
                  anotacao={anotacao}
                  versoes={versoes.filter((v) => v.anotacaoId === anotacao.id)}
                  podeEditar={podeAnotar && anotacao.autorId === sessao.id}
                  podeAnotar={podeAnotar}
                />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <SecaoAnexos sessao={sessao} pacienteId={pacienteId} />

      <SecaoDocumentos sessao={sessao} pacienteId={pacienteId} />
    </>
  );
}
