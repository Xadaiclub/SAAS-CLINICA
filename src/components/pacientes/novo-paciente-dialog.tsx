"use client";

import { criarPaciente } from "@/lib/actions/pacientes";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field, Input, Select } from "@/components/ui/form";

type Opcao = { id: string; nome: string };

export function NovoPacienteDialog({
  unidades,
  unidadeFixa,
  variante = "primary",
  rotulo = "Cadastrar paciente",
}: {
  unidades: Opcao[];
  unidadeFixa: string | null;
  variante?: "primary" | "secondary";
  rotulo?: string;
}) {
  return (
    <FormDialog
      acao={criarPaciente}
      rotuloBotao={rotulo}
      titulo="Cadastrar paciente"
      descricao="Só o necessário para chamar na recepção. O resto a gente completa depois."
      variant={variante}
      rotuloSubmit="Salvar cadastro"
      largura="max-w-xl"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nome completo" htmlFor="nome" className="sm:col-span-2">
          <Input
            id="nome"
            name="nome"
            required
            placeholder="Ex.: Marina Alves Ribeiro"
          />
        </Field>

        <Field label="CPF" htmlFor="cpf" ajuda="Aparece mascarado nas listas.">
          <Input
            id="cpf"
            name="cpf"
            required
            inputMode="numeric"
            maxLength={14}
            placeholder="000.000.000-00"
          />
        </Field>

        <Field label="Data de nascimento" htmlFor="dataNascimento">
          <Input id="dataNascimento" name="dataNascimento" type="date" />
        </Field>

        <Field label="Telefone" htmlFor="telefone" ajuda="Com DDD, para confirmação.">
          <Input
            id="telefone"
            name="telefone"
            type="tel"
            placeholder="(11) 90000-0000"
          />
        </Field>

        <Field label="E-mail" htmlFor="email">
          <Input id="email" name="email" type="email" placeholder="nome@email.com" />
        </Field>

        <Field label="Convênio" htmlFor="convenio">
          <Select id="convenio" name="convenio" defaultValue="Particular">
            <option value="Particular">Particular</option>
            <option value="Unimed">Unimed</option>
            <option value="Bradesco Saúde">Bradesco Saúde</option>
            <option value="SulAmérica">SulAmérica</option>
            <option value="Amil">Amil</option>
          </Select>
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
