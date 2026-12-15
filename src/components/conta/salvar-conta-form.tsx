"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, Input } from "@/components/ui/form";
import { Aviso } from "@/components/ui/feedback";
import { salvarConta } from "@/lib/actions/conta";
import type { EstadoAcao } from "@/components/ui/form-dialog";
import { mascaraTelefone } from "@/lib/format";

export function SalvarContaForm({
  nome,
  email,
  telefone,
  avisosEmail,
  avisosWhatsapp,
}: {
  nome: string;
  email: string;
  telefone: string | null;
  avisosEmail: boolean;
  avisosWhatsapp: boolean;
}) {
  const [estado, formAction, enviando] = useActionState(
    salvarConta,
    {} as EstadoAcao,
  );

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Seus dados</CardTitle>
          <CardDescription>
            O time da clínica usa o telefone para confirmar consultas. Mantenha
            atualizado.
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="flex flex-col gap-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nome" htmlFor="nome">
              <Input id="nome" name="nome" required defaultValue={nome} />
            </Field>
            <Field label="Telefone" htmlFor="telefone">
              <Input
                id="telefone"
                name="telefone"
                type="tel"
                defaultValue={telefone ?? ""}
                placeholder={mascaraTelefone(telefone) ?? "(11) 90000-0000"}
              />
            </Field>
            <Field label="E-mail de acesso" htmlFor="email" className="sm:col-span-2">
              <Input id="email" value={email} disabled readOnly />
            </Field>
          </div>

          <fieldset className="flex flex-col gap-3">
            <legend className="text-sm font-medium">Avisos que você recebe</legend>
            <label className="flex min-h-11 items-center gap-3 rounded-control px-1 text-sm">
              <input
                type="checkbox"
                name="avisosEmail"
                defaultChecked={avisosEmail}
                className="size-4 accent-[#0e7c66]"
              />
              Resumo do dia por e-mail
            </label>
            <label className="flex min-h-11 items-center gap-3 rounded-control px-1 text-sm">
              <input
                type="checkbox"
                name="avisosWhatsapp"
                defaultChecked={avisosWhatsapp}
                className="size-4 accent-[#0e7c66]"
              />
              Aviso de falta e retorno por WhatsApp
            </label>
          </fieldset>

          {estado.erro ? (
            <Aviso tom="erro" titulo="Não foi possível salvar">
              {estado.erro}
            </Aviso>
          ) : null}
          {estado.mensagem ? <Aviso tom="sucesso">{estado.mensagem}</Aviso> : null}

          <div>
            <Button type="submit" variant="primary" size="lg" disabled={enviando}>
              {enviando ? <Loader2 className="animate-spin" /> : null}
              Salvar alterações
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
