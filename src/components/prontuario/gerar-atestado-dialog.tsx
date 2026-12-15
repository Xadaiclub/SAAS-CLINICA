"use client";

import { ClipboardCheck } from "lucide-react";

import { gerarAtestado } from "@/lib/actions/prontuario";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field, Input } from "@/components/ui/form";
import { dataIsoParaInput } from "@/lib/format";

type Props = {
  pacienteId: string;
  consultaId?: string | null;
  rotuloBotao?: string;
};

export function GerarAtestadoDialog({
  pacienteId,
  consultaId = null,
  rotuloBotao = "Gerar atestado",
}: Props) {
  return (
    <FormDialog
      acao={gerarAtestado}
      rotuloBotao={rotuloBotao}
      icone={<ClipboardCheck />}
      titulo="Novo atestado médico"
      descricao="Período de afastamento em dias. O documento é permanente — não pode ser editado nem excluído."
      rotuloSubmit="Gerar atestado"
    >
      <input type="hidden" name="pacienteId" value={pacienteId} />
      {consultaId ? (
        <input type="hidden" name="consultaId" value={consultaId} />
      ) : null}

      <Field label="Início do afastamento" htmlFor="inicio">
        <Input
          id="inicio"
          name="inicio"
          type="date"
          defaultValue={dataIsoParaInput()}
          required
        />
      </Field>
      <Field label="Dias" htmlFor="dias" ajuda="Entre 1 e 90 dias.">
        <Input
          id="dias"
          name="dias"
          type="number"
          min={1}
          max={90}
          defaultValue={1}
          required
        />
      </Field>
      <Field label="CID (opcional)" htmlFor="cid">
        <Input id="cid" name="cid" maxLength={100} placeholder="Ex.: M54.5" />
      </Field>
    </FormDialog>
  );
}
