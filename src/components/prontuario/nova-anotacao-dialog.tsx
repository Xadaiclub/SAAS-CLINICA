"use client";

import { Plus } from "lucide-react";

import { salvarAnotacao } from "@/lib/actions/prontuario";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field, Textarea } from "@/components/ui/form";

type Props = {
  pacienteId: string;
  /** Presente = anotação vinculada à consulta (correção pós-travamento — spec §2). */
  consultaId?: string | null;
  rotuloBotao?: string;
};

/** Anotação avulsa (ficha) ou correção vinculada à consulta (atendimento). */
export function NovaAnotacaoDialog({
  pacienteId,
  consultaId = null,
  rotuloBotao = "Nova anotação",
}: Props) {
  const correcao = Boolean(consultaId);
  return (
    <FormDialog
      acao={salvarAnotacao}
      rotuloBotao={rotuloBotao}
      icone={<Plus />}
      titulo={correcao ? "Nova anotação (correção)" : "Nova anotação clínica"}
      descricao={
        correcao
          ? "Correção registrada como nova anotação vinculada à mesma consulta; a anterior permanece no histórico."
          : "Registro avulso do prontuário, sem consulta vinculada."
      }
      rotuloSubmit="Registrar"
      largura="max-w-xl"
    >
      <input type="hidden" name="pacienteId" value={pacienteId} />
      {consultaId ? (
        <input type="hidden" name="consultaId" value={consultaId} />
      ) : null}

      <Field label="Queixa principal" htmlFor="queixa-avulsa">
        <Textarea
          id="queixa-avulsa"
          name="queixa"
          rows={2}
          maxLength={2000}
        />
      </Field>
      <Field label="Observação" htmlFor="observacao-avulsa">
        <Textarea
          id="observacao-avulsa"
          name="observacao"
          rows={4}
          maxLength={5000}
        />
      </Field>
      <Field label="Conduta" htmlFor="conduta-avulsa">
        <Textarea
          id="conduta-avulsa"
          name="conduta"
          rows={3}
          maxLength={5000}
        />
      </Field>
    </FormDialog>
  );
}
