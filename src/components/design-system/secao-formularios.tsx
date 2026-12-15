import { Pencil } from "lucide-react";

import { Bloco } from "@/components/design-system/bloco";
import { ExemploToast } from "@/components/design-system/exemplo-toast";
import {
  acaoDemonstrativa,
  acaoDemonstrativaErro,
} from "@/lib/actions/design-system";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescricao, DialogTitulo, DialogTrigger } from "@/components/ui/dialog";
import { Field, Input, Label, Select, Textarea } from "@/components/ui/form";
import { FormDialog } from "@/components/ui/form-dialog";

/** Catálogo de formulários e overlays, com comportamento vivo. */
export function SecaoFormularios() {
  return (
    <>
      <h2 className="text-base font-semibold">Formulários e overlays</h2>
      <p className="mt-1 max-w-[70ch] text-sm text-muted-foreground">
        Erros de action voltam como <code>Aviso tom=&quot;erro&quot;</code> dentro
        do form; sucesso fecha o dialog. Os exemplos abaixo funcionam de verdade.
      </p>
      <div className="mt-4 flex flex-col gap-6">
        <Bloco
          id="form-campo"
          titulo="Field + Input"
          descricao="Field traz rótulo, campo e texto de ajuda juntos. Placeholder nunca substitui o rótulo."
        >
          <div className="grid max-w-md gap-4">
            <Field
              label="Nome do paciente"
              htmlFor="ds-nome"
              ajuda="Como o nome aparece na agenda e no prontuário."
            >
              <Input id="ds-nome" placeholder="Ex.: Marina Alves Ribeiro" />
            </Field>
            <Field label="Observação" htmlFor="ds-obs">
              <Textarea
                id="ds-obs"
                rows={3}
                placeholder="Quebras de linha são preservadas."
              />
            </Field>
            <Field label="Tipo de consulta" htmlFor="ds-tipo">
              <Select id="ds-tipo" defaultValue="retorno">
                <option value="primeira_consulta">Primeira consulta</option>
                <option value="retorno">Retorno</option>
                <option value="exame">Exame</option>
              </Select>
            </Field>
            <Label htmlFor="ds-label">Label isolado (para controles custom)</Label>
            <Input id="ds-label" placeholder="Input sem Field — evite; prefira Field" />
          </div>
        </Bloco>

        <Bloco
          id="form-dialog"
          titulo="FormDialog (vivo)"
          descricao="Botão de abertura secundário (com ícone), form com Field, submit com loading, sucesso fecha e dispara toast pelo FormDialog da tela."
        >
          <FormDialog
            acao={acaoDemonstrativa}
            rotuloBotao="Abrir dialog de exemplo"
            icone={<Pencil />}
            titulo="Exemplo de dialog"
            descricao="Salve para ver o fluxo completo de sucesso (fecha e reseta)."
            rotuloSubmit="Salvar exemplo"
            largura="max-w-xl"
          >
            <Field label="Medicamento" htmlFor="ds-dialog-med">
              <Input id="ds-dialog-med" placeholder="Ex.: Dipirona 500 mg" />
            </Field>
            <Field
              label="Posologia"
              htmlFor="ds-dialog-poso"
              ajuda="Ajuda contextual aparece sob o campo."
            >
              <Textarea id="ds-dialog-poso" rows={2} placeholder="1 comprimido a cada 8 horas." />
            </Field>
          </FormDialog>
        </Bloco>

        <Bloco
          id="form-dialog-erro"
          titulo="FormDialog com erro (vivo)"
          descricao="Action que retorna erro — o dialog PERMANECE aberto com o Aviso vermelho."
        >
          <FormDialog
            acao={acaoDemonstrativaErro}
            rotuloBotao="Abrir dialog com erro"
            titulo="Exemplo de validação"
            descricao="Este exemplo sempre falha para demonstrar o Aviso de erro inline."
            rotuloSubmit="Tentar salvar"
          >
            <Field label="Campo" htmlFor="ds-dialog-erro">
              <Input id="ds-dialog-erro" placeholder="Qualquer valor" />
            </Field>
          </FormDialog>
        </Bloco>

        <Bloco
          id="dialog-base"
          titulo="Dialog base (não-form)"
          descricao="Para overlays de confirmação ou conteúdo que não é formulário."
        >
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="secondary">Abrir dialog simples</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogTitulo>Conteúdo não-formulário</DialogTitulo>
              <DialogDescricao>
                O fechamento (X) é automático; foco é preso pelo Radix.
              </DialogDescricao>
              <p className="mt-4 text-sm">
                Use FormDialog quando houver action envolvida — ele já traz
                estado, erros e fechamento no sucesso.
              </p>
            </DialogContent>
          </Dialog>
        </Bloco>

        <Bloco
          id="toast"
          titulo="Toast"
          descricao="Feedback efêmero (4,2s) para resultados de actions que não estão em dialog. Disparado imperativamente pelo helper toast()."
        >
          <ExemploToast />
        </Bloco>
      </div>
    </>
  );
}
