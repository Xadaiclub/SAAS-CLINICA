"use client";

import { Pencil } from "lucide-react";

import { editarAnotacao } from "@/lib/actions/prontuario";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field, Textarea } from "@/components/ui/form";

type Props = {
  anotacaoId: string;
  queixa: string;
  observacao: string;
  conduta: string;
};

/** Edição do autor dentro da janela de 24h — spec §2. */
export function EditarAnotacaoDialog({
  anotacaoId,
  queixa,
  observacao,
  conduta,
}: Props) {
  return (
    <FormDialog
      acao={editarAnotacao}
      rotuloBotao="Editar"
      icone={<Pencil />}
      titulo="Editar anotação"
      descricao="Você tem 24 horas desde a última gravação. A versão anterior fica no histórico da anotação."
      rotuloSubmit="Salvar alteração"
      largura="max-w-xl"
    >
      <input type="hidden" name="anotacaoId" value={anotacaoId} />

      <Field label="Queixa principal" htmlFor="queixa-edicao">
        <Textarea
          id="queixa-edicao"
          name="queixa"
          rows={2}
          maxLength={2000}
          defaultValue={queixa}
        />
      </Field>
      <Field label="Observação do exame" htmlFor="observacao-edicao">
        <Textarea
          id="observacao-edicao"
          name="observacao"
          rows={4}
          maxLength={5000}
          defaultValue={observacao}
        />
      </Field>
      <Field label="Conduta" htmlFor="conduta-edicao">
        <Textarea
          id="conduta-edicao"
          name="conduta"
          rows={3}
          maxLength={5000}
          defaultValue={conduta}
        />
      </Field>
    </FormDialog>
  );
}
