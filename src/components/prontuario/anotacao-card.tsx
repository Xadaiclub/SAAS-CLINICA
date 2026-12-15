import Link from "next/link";

import { NovaAnotacaoDialog } from "@/components/prontuario/nova-anotacao-dialog";
import { EditarAnotacaoDialog } from "@/components/prontuario/editar-anotacao-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  anotacaoEditavel,
  type AnotacaoProntuario,
  type VersaoProntuario,
} from "@/lib/data/prontuario";
import { horaCurta, tituloDoDia } from "@/lib/format";

type Props = {
  anotacao: AnotacaoProntuario;
  versoes: VersaoProntuario[];
  podeEditar: boolean;
  /** `prontuario.anotar` da sessão — habilita correção e o link da consulta. */
  podeAnotar: boolean;
};

export function AnotacaoCard({
  anotacao,
  versoes,
  podeEditar,
  podeAnotar,
}: Props) {
  // `podeEditar` já garante que o autor é o usuário da sessão (seção-pai);
  // o helper reusa o mesmo campo para avaliar só a janela de 24h.
  const editavel = podeEditar && anotacaoEditavel(anotacao, anotacao.autorId);
  const totalVersoes = versoes.length + 1;

  return (
    <li className="border-b border-divider px-6 py-5 last:border-b-0">
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm font-medium">
          {tituloDoDia(anotacao.criadoEm)} · {horaCurta(anotacao.criadoEm)}
        </p>
        <Badge tom="neutro">{anotacao.autorNome}</Badge>
        {anotacao.consultaId ? null : <Badge tom="destaque">Avulsa</Badge>}
        {versoes.length > 0 ? (
          <Badge tom="neutro">
            {totalVersoes} {totalVersoes === 1 ? "versão" : "versões"}
          </Badge>
        ) : null}
        {/* A consulta vinculada pertence à agenda do AUTOR da anotação —
            para outro médico (paciente compartilhado) o link seria 404
            (revisão final, I1). `podeEditar` já garante autor + permissão. */}
        {podeEditar && anotacao.consultaId ? (
          <Button asChild variant="ghost" size="sm">
            <Link href={`/atendimento/${anotacao.consultaId}`}>
              Ver consulta
            </Link>
          </Button>
        ) : null}
        {editavel ? (
          <div className="ml-auto">
            <EditarAnotacaoDialog
              anotacaoId={anotacao.id}
              queixa={anotacao.queixa}
              observacao={anotacao.observacao}
              conduta={anotacao.conduta}
            />
          </div>
        ) : null}
      </div>

      <dl className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <dt className="text-[12px] tracking-[0.04em] text-muted-foreground uppercase">
            Queixa
          </dt>
          <dd className="mt-0.5 whitespace-pre-line text-sm">
            {anotacao.queixa || "—"}
          </dd>
        </div>
        <div>
          <dt className="text-[12px] tracking-[0.04em] text-muted-foreground uppercase">
            Observação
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

      {podeAnotar && !editavel ? (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <span className="text-[13px] text-muted-foreground">
            Janela de 24h encerrada.
          </span>
          {/* Correção só para o autor — mesmo gate do link acima (I1). */}
          {podeEditar && anotacao.consultaId ? (
            <NovaAnotacaoDialog
              pacienteId={anotacao.pacienteId}
              consultaId={anotacao.consultaId}
              rotuloBotao="Nova anotação (correção)"
            />
          ) : null}
        </div>
      ) : null}

      {versoes.length > 0 ? (
        <details className="mt-3">
          <summary className="cursor-pointer text-[13px] text-muted-foreground">
            Versões anteriores ({versoes.length})
          </summary>
          <ul className="mt-2 flex flex-col gap-3 border-l border-divider pl-4">
            {versoes.map((v) => (
              <li key={v.id} className="text-sm">
                <p className="text-[13px] text-muted-foreground">
                  v{v.versao} · gravada em {tituloDoDia(v.criadoEm)} às{" "}
                  {horaCurta(v.criadoEm)}
                </p>
                <p className="whitespace-pre-line">
                  <strong>Queixa:</strong> {v.queixa || "—"} ·{" "}
                  <strong>Observação:</strong> {v.observacao || "—"} ·{" "}
                  <strong>Conduta:</strong> {v.conduta || "—"}
                </p>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </li>
  );
}
