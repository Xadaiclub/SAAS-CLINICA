"use client";

import { excluirAnexo } from "@/lib/actions/prontuario";
import { FormDialog } from "@/components/ui/form-dialog";

type Props = {
  anexoId: string;
  nomeOriginal: string;
};

/** Remoção do anexo pelo autor, dentro da janela — spec §5.4. */
export function ExcluirAnexoDialog({ anexoId, nomeOriginal }: Props) {
  return (
    <FormDialog
      acao={excluirAnexo}
      rotuloBotao="Remover"
      variant="ghost"
      titulo="Remover anexo"
      descricao={`O arquivo "${nomeOriginal}" sai do prontuário e do disco. Esta ação não tem desfazer.`}
      rotuloSubmit="Remover"
    >
      <input type="hidden" name="anexoId" value={anexoId} />
    </FormDialog>
  );
}
