"use client";

import { Building2 } from "lucide-react";

import { criarRede } from "@/lib/actions/redes";
import { FormDialog } from "@/components/ui/form-dialog";
import { Field, Input } from "@/components/ui/form";

/**
 * Provisionamento de nova clínica (back-office do dono do SaaS):
 * cria a rede + o usuário admin dela numa transação.
 */
export function NovaRedeDialog() {
  return (
    <FormDialog
      acao={criarRede}
      rotuloBotao="Nova clínica"
      icone={<Building2 />}
      titulo="Nova clínica"
      descricao="Cria a rede, a unidade principal e o admin dela. Copie o link de acesso e envie para o admin — ele define a própria senha."
      manterAbertoNoSucesso
      rotuloSubmit="Criar clínica"
      largura="max-w-xl"
    >
      <Field
        label="Nome da clínica"
        htmlFor="nome"
        ajuda="Aparece no menu e nos cabeçalhos das telas da equipe."
      >
        <Input id="nome" name="nome" placeholder="Ex.: Hospital Santa Clara" required />
      </Field>
      <Field
        label="Slug"
        htmlFor="slug"
        ajuda="Identificador interno — minúsculas, números e hífens."
      >
        <Input id="slug" name="slug" placeholder="Ex.: santa-clara" required />
      </Field>
      <Field
        label="Endereço da unidade principal"
        htmlFor="endereco"
        ajuda="A primeira unidade nasce junto com a clínica."
      >
        <Input
          id="endereco"
          name="endereco"
          required
          placeholder="Ex.: Rua das Flores, 120 — Centro"
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-[1fr_100px]">
        <Field label="Cidade" htmlFor="cidade">
          <Input id="cidade" name="cidade" required placeholder="Ex.: São Paulo" />
        </Field>
        <Field label="UF" htmlFor="uf">
          <Input id="uf" name="uf" required maxLength={2} placeholder="SP" />
        </Field>
      </div>
      <Field
        label="Nome do admin"
        htmlFor="adminNome"
        ajuda="A pessoa que vai administrar as unidades e a equipe da clínica."
      >
        <Input id="adminNome" name="adminNome" placeholder="Ex.: Admin Santa Clara" required />
      </Field>
      <Field label="E-mail do admin" htmlFor="adminEmail">
        <Input
          id="adminEmail"
          name="adminEmail"
          type="email"
          placeholder="admin@santaclara.com.br"
          required
        />
      </Field>
    </FormDialog>
  );
}
