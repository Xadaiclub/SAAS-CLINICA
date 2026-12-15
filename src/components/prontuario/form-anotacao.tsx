"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";

import { Aviso } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/form";
import type { EstadoAcao } from "@/components/ui/form-dialog";

type Props = {
  acao: (estado: EstadoAcao, formData: FormData) => Promise<EstadoAcao>;
  pacienteId: string;
  consultaId?: string | null;
  anotacao?: {
    id: string;
    queixa: string;
    observacao: string;
    conduta: string;
  } | null;
  rotuloBotao?: string;
};

/**
 * Formulário da anotação clínica. No atendimento entra como formulário de
 * criação; a edição usa `EditarAnotacaoDialog` para herdar o comportamento
 * de dialog do resto do app.
 */
export function FormAnotacao({
  acao,
  pacienteId,
  consultaId = null,
  anotacao = null,
  rotuloBotao = "Registrar anotação",
}: Props) {
  const [estado, formAction, enviando] = useActionState(acao, {} as EstadoAcao);
  const editando = Boolean(anotacao);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="pacienteId" value={pacienteId} />
      {consultaId ? (
        <input type="hidden" name="consultaId" value={consultaId} />
      ) : null}
      {anotacao ? (
        <input type="hidden" name="anotacaoId" value={anotacao.id} />
      ) : null}

      <Field
        label="Queixa principal"
        htmlFor="queixa"
        ajuda="O que o paciente relatou, nas palavras dele."
      >
        <Textarea
          id="queixa"
          name="queixa"
          rows={2}
          maxLength={2000}
          defaultValue={anotacao?.queixa ?? ""}
          placeholder="Ex.: Dor lombar há três dias, piora ao levantar peso."
        />
      </Field>

      <Field label="Observação do exame" htmlFor="observacao">
        <Textarea
          id="observacao"
          name="observacao"
          rows={4}
          maxLength={5000}
          defaultValue={anotacao?.observacao ?? ""}
          placeholder="Sinais vitais, achados do exame físico, o que foi verificado."
        />
      </Field>

      <Field
        label="Conduta"
        htmlFor="conduta"
        ajuda="O que foi orientado, prescrito ou encaminhado."
      >
        <Textarea
          id="conduta"
          name="conduta"
          rows={3}
          maxLength={5000}
          defaultValue={anotacao?.conduta ?? ""}
          placeholder="Ex.: Meloxicam 15 mg por 5 dias; retorno em 2 semanas."
        />
      </Field>

      {estado.ok && estado.mensagem ? (
        <Aviso tom="sucesso">{estado.mensagem}</Aviso>
      ) : null}
      {estado.erro ? (
        <Aviso tom="erro" titulo="Não foi possível salvar">
          {estado.erro}
        </Aviso>
      ) : null}

      <div className="flex justify-end">
        <Button type="submit" variant="primary" size="md" disabled={enviando}>
          {enviando ? <Loader2 className="animate-spin" /> : null}
          {editando ? "Salvar alteração" : rotuloBotao}
        </Button>
      </div>
    </form>
  );
}
