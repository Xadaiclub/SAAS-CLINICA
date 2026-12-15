"use client";

import { useRef, useState } from "react";
import { Pill, Plus, X } from "lucide-react";

import { gerarReceita } from "@/lib/actions/prontuario";
import { Button } from "@/components/ui/button";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field, Input, Textarea } from "@/components/ui/form";

type Props = {
  pacienteId: string;
  consultaId?: string | null;
  rotuloBotao?: string;
};

const MAX_ITENS = 10;

export function GerarReceitaDialog({
  pacienteId,
  consultaId = null,
  rotuloBotao = "Gerar receita",
}: Props) {
  return (
    <FormDialog
      acao={gerarReceita}
      rotuloBotao={rotuloBotao}
      icone={<Pill />}
      titulo="Nova receita"
      descricao="Itens estruturados de medicamento e posologia. O documento é permanente — não pode ser editado nem excluído."
      rotuloSubmit="Gerar receita"
      largura="max-w-xl"
    >
      <FormReceita pacienteId={pacienteId} consultaId={consultaId} />
    </FormDialog>
  );
}

/** Estado mora no filho do dialog: cada abertura re-inicia as linhas (Radix desmonta o conteúdo). */
function FormReceita({
  pacienteId,
  consultaId,
}: {
  pacienteId: string;
  consultaId: string | null;
}) {
  const [linhas, setLinhas] = useState<{ id: number }[]>([{ id: 0 }]);
  const proximoId = useRef(1);

  return (
    <>
      <input type="hidden" name="pacienteId" value={pacienteId} />
      {consultaId ? (
        <input type="hidden" name="consultaId" value={consultaId} />
      ) : null}

      {linhas.map((linha, indice) => (
        <div
          key={linha.id}
          className="flex flex-col gap-2 rounded-card border border-divider p-3"
        >
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">Item {indice + 1}</p>
            {linhas.length > 1 ? (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Remover item ${indice + 1}`}
                onClick={() =>
                  setLinhas(linhas.filter((l) => l.id !== linha.id))
                }
              >
                <X />
              </Button>
            ) : null}
          </div>

          <Field label="Medicamento" htmlFor={`medicamento-${linha.id}`}>
            <Input
              id={`medicamento-${linha.id}`}
              name="medicamento"
              maxLength={200}
              placeholder="Ex.: Meloxicam 15 mg — comprimidos"
            />
          </Field>
          <Field label="Posologia" htmlFor={`posologia-${linha.id}`}>
            <Textarea
              id={`posologia-${linha.id}`}
              name="posologia"
              rows={2}
              maxLength={300}
              placeholder="Ex.: 1 comprimido a cada 24 horas, por 5 dias, após o café."
            />
          </Field>
          <Field
            label="Instruções (opcional)"
            htmlFor={`instrucoes-${linha.id}`}
          >
            <Input
              id={`instrucoes-${linha.id}`}
              name="instrucoes"
              maxLength={300}
              placeholder="Ex.: ingerir com bastante água"
            />
          </Field>
        </div>
      ))}

      <div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={linhas.length >= MAX_ITENS}
          onClick={() => {
            setLinhas([...linhas, { id: proximoId.current }]);
            proximoId.current += 1;
          }}
        >
          <Plus />
          Adicionar item
        </Button>
      </div>
    </>
  );
}
