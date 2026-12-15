"use client";

import Link from "next/link";
import { useActionState } from "react";

import { definirSenhaComConvite } from "@/lib/actions/acesso";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { Aviso } from "@/components/ui/feedback";
import type { EstadoAcao } from "@/components/ui/form-dialog";

/** Formulário público de definição de senha (convite/redefinição por token). */
export function DefinirSenhaForm({ token }: { token: string }) {
  const [estado, formAction, enviando] = useActionState(
    definirSenhaComConvite,
    {} as EstadoAcao,
  );
  const definida = Boolean(estado.ok);

  if (definida) {
    return (
      <div className="flex flex-col gap-4">
        <Aviso tom="sucesso" titulo="Senha definida!">
          {estado.mensagem}
        </Aviso>
        <Button asChild variant="primary" size="lg">
          <Link href="/login">Ir para o login</Link>
        </Button>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />

      <Field
        label="Nova senha"
        htmlFor="senha"
        ajuda="Mínimo de 8 caracteres."
      >
        <Input
          id="senha"
          name="senha"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          required
        />
      </Field>
      <Field label="Confirmar nova senha" htmlFor="confirmar">
        <Input
          id="confirmar"
          name="confirmar"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
        />
      </Field>

      {estado.erro ? (
        <Aviso tom="erro" titulo="Não foi possível definir a senha">
          {estado.erro}
        </Aviso>
      ) : null}

      <Button type="submit" variant="primary" size="lg" disabled={enviando}>
        Definir senha
      </Button>
    </form>
  );
}
