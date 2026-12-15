import { criarProfissional } from "@/lib/actions/profissionais";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field, Input, Select } from "@/components/ui/form";

type Opcao = { id: string; nome: string };

export function NovoProfissionalDialog({
  unidades,
  unidadeFixa,
  variante = "primary",
  rotulo = "Cadastrar profissional",
}: {
  unidades: Opcao[];
  unidadeFixa: string | null;
  variante?: "primary" | "secondary";
  rotulo?: string;
}) {
  return (
    <FormDialog
      acao={criarProfissional}
      rotuloBotao={rotulo}
      titulo="Cadastrar profissional"
      descricao="Cadastre quem atende na unidade para que a agenda já comece a funcionar."
      variant={variante}
      rotuloSubmit="Salvar profissional"
      largura="max-w-xl"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nome" htmlFor="nome" className="sm:col-span-2">
          <Input id="nome" name="nome" required placeholder="Ex.: Rafael Moraes" />
        </Field>

        <Field label="Especialidade" htmlFor="especialidade">
          <Select id="especialidade" name="especialidade" defaultValue="Clínico geral">
            <option value="Clínico geral">Clínico geral</option>
            <option value="Cardiologia">Cardiologia</option>
            <option value="Pediatria">Pediatria</option>
            <option value="Ginecologia">Ginecologia</option>
            <option value="Ortopedia">Ortopedia</option>
            <option value="Dermatologia">Dermatologia</option>
          </Select>
        </Field>

        <Field
          label="Registro (CRM/COREN)"
          htmlFor="conselho"
          ajuda="Ex.: CRM-SP 123456"
        >
          <Input id="conselho" name="conselho" placeholder="CRM-SP 123456" />
        </Field>

        <Field label="Telefone" htmlFor="telefone">
          <Input id="telefone" name="telefone" type="tel" placeholder="(11) 90000-0000" />
        </Field>

        {unidadeFixa ? (
          <input type="hidden" name="unidadeId" value={unidadeFixa} />
        ) : (
          <Field label="Unidade" htmlFor="unidadeId" className="sm:col-span-2">
            <Select id="unidadeId" name="unidadeId" required defaultValue="">
              <option value="" disabled>
                Escolha a unidade
              </option>
              {unidades.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nome}
                </option>
              ))}
            </Select>
          </Field>
        )}
      </div>
    </FormDialog>
  );
}
