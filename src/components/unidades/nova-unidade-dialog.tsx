import { criarUnidade } from "@/lib/actions/unidades";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field, Input } from "@/components/ui/form";

export function NovaUnidadeDialog({
  abrirAutomaticamente = false,
  variante = "primary",
  rotulo = "Nova unidade",
}: {
  abrirAutomaticamente?: boolean;
  variante?: "primary" | "secondary";
  rotulo?: string;
}) {
  return (
    <FormDialog
      acao={criarUnidade}
      rotuloBotao={rotulo}
      titulo="Nova unidade"
      descricao="Cadastre a unidade e depois crie os acessos do time local."
      variant={variante}
      rotuloSubmit="Criar unidade"
      largura="max-w-xl"
      abrirAutomaticamente={abrirAutomaticamente}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nome" htmlFor="nome" className="sm:col-span-2">
          <Input
            id="nome"
            name="nome"
            required
            placeholder="Ex.: Unidade Vila Mariana"
          />
        </Field>

        <Field label="Cidade" htmlFor="cidade">
          <Input id="cidade" name="cidade" required placeholder="Ex.: São Paulo" />
        </Field>

        <Field label="UF" htmlFor="uf" ajuda="Duas letras, ex.: SP">
          <Input id="uf" name="uf" required maxLength={2} placeholder="SP" />
        </Field>

        <Field label="Endereço" htmlFor="endereco" className="sm:col-span-2">
          <Input
            id="endereco"
            name="endereco"
            placeholder="Ex.: Rua Domingos de Morais, 1200"
          />
        </Field>

        <Field label="Telefone" htmlFor="telefone">
          <Input id="telefone" name="telefone" type="tel" placeholder="(11) 3000-0000" />
        </Field>
      </div>
    </FormDialog>
  );
}
