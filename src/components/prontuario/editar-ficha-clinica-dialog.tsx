"use client";

import { useState } from "react";
import { Pencil, Plus, X } from "lucide-react";

import { salvarFichaClinica } from "@/lib/actions/prontuario";
import { Button } from "@/components/ui/button";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field, Input } from "@/components/ui/form";

const MAX_ITENS = 30;

type Props = {
  pacienteId: string;
  ficha: {
    alergias: string[];
    condicoesCronicas: string[];
    medicacoesContinuas: string[];
  };
};

/**
 * Edição da ficha clínica — spec §5.2 (adicionar/remover itens de lista).
 * O estado mora em `FormFichaClinica`, filho do `FormDialog`: o conteúdo do
 * dialog desmonta ao fechar (Radix), então cada abertura re-inicia as listas
 * com o estado atual do servidor.
 */
export function EditarFichaClinicaDialog({ pacienteId, ficha }: Props) {
  return (
    <FormDialog
      acao={salvarFichaClinica}
      rotuloBotao="Editar"
      icone={<Pencil />}
      titulo="Editar ficha clínica"
      descricao="Listas simples: cada linha é um item. Itens vazios são descartados ao salvar."
      rotuloSubmit="Salvar ficha"
      largura="max-w-xl"
    >
      <FormFichaClinica pacienteId={pacienteId} ficha={ficha} />
    </FormDialog>
  );
}

function FormFichaClinica({ pacienteId, ficha }: Props) {
  const [alergias, setAlergias] = useState<string[]>(ficha.alergias);
  const [condicoes, setCondicoes] = useState<string[]>(ficha.condicoesCronicas);
  const [medicacoes, setMedicacoes] = useState<string[]>(
    ficha.medicacoesContinuas,
  );

  return (
    <>
      <input type="hidden" name="pacienteId" value={pacienteId} />

      <ListaItens
        legenda="Alergias"
        nome="alergias"
        placeholder="Ex.: Dipirona"
        itens={alergias}
        aoMudar={setAlergias}
      />
      <ListaItens
        legenda="Condições crônicas"
        nome="condicoesCronicas"
        placeholder="Ex.: Hipertensão"
        itens={condicoes}
        aoMudar={setCondicoes}
      />
      <ListaItens
        legenda="Medicações contínuas"
        nome="medicacoesContinuas"
        placeholder="Ex.: Losartana 50 mg"
        itens={medicacoes}
        aoMudar={setMedicacoes}
      />
    </>
  );
}

function ListaItens({
  legenda,
  nome,
  placeholder,
  itens,
  aoMudar,
}: {
  legenda: string;
  nome: string;
  placeholder: string;
  itens: string[];
  aoMudar: (itens: string[]) => void;
}) {
  return (
    <Field label={`${legenda} (${itens.length})`}>
      <div className="flex flex-col gap-2">
        {itens.map((item, indice) => (
          <div key={indice} className="flex gap-2">
            <Input
              name={nome}
              value={item}
              maxLength={120}
              placeholder={placeholder}
              onChange={(evento) =>
                aoMudar(
                  itens.map((valor, i) =>
                    i === indice ? evento.target.value : valor,
                  ),
                )
              }
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Remover item de ${legenda}`}
              onClick={() => aoMudar(itens.filter((_, i) => i !== indice))}
            >
              <X />
            </Button>
          </div>
        ))}
        <div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={itens.length >= MAX_ITENS}
            onClick={() => aoMudar([...itens, ""])}
          >
            <Plus />
            Adicionar
          </Button>
        </div>
      </div>
    </Field>
  );
}
