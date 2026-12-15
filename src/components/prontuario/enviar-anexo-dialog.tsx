"use client";

import { Paperclip } from "lucide-react";

import { enviarAnexo } from "@/lib/actions/prontuario";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field, Input } from "@/components/ui/form";

type Props = {
  pacienteId: string;
  /** Presente = anexo do atendimento, vinculado à anotação. */
  anotacaoId?: string | null;
  rotuloBotao?: string;
};

export function EnviarAnexoDialog({
  pacienteId,
  anotacaoId = null,
  rotuloBotao = "Anexar documento",
}: Props) {
  return (
    <FormDialog
      acao={enviarAnexo}
      rotuloBotao={rotuloBotao}
      icone={<Paperclip />}
      titulo="Anexar documento"
      descricao="PDF, JPG ou PNG até 10 MB. O arquivo entra no prontuário do paciente."
      rotuloSubmit="Anexar"
    >
      <input type="hidden" name="pacienteId" value={pacienteId} />
      {anotacaoId ? (
        <input type="hidden" name="anotacaoId" value={anotacaoId} />
      ) : null}

      <Field
        label="Arquivo"
        htmlFor="arquivo"
        ajuda="Formatos aceitos: PDF, JPG e PNG (até 10 MB)."
      >
        <Input
          id="arquivo"
          name="arquivo"
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          required
        />
      </Field>
    </FormDialog>
  );
}
