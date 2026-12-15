"use client";

import { useActionState } from "react";

import { alterarSenha } from "@/lib/actions/conta";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { Aviso } from "@/components/ui/feedback";
import type { EstadoAcao } from "@/components/ui/form-dialog";

/** Troca de senha do próprio usuário (configurações → Segurança). */
export function AlterarSenhaForm() {
  const [estado, formAction, enviando] = useActionState(
    alterarSenha,
    {} as EstadoAcao,
  );

  return (
    <form action={formAction} className="flex max-w-md flex-col gap-4">
      <Field label="Senha atual" htmlFor="senhaAtual" ajuda="Deixe vazia se a sua conta ainda não tem senha definida.">
        <Input
          id="senhaAtual"
          name="senhaAtual"
          type="password"
          autoComplete="current-password"
        />
      </Field>
      <Field label="Nova senha" htmlFor="novaSenha" ajuda="Mínimo de 8 caracteres.">
        <Input
          id="novaSenha"
          name="novaSenha"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          required
        />
      </Field>

      {estado.erro ? (
        <Aviso tom="erro" titulo="Não foi possível alterar">
          {estado.erro}
        </Aviso>
      ) : null}
      {estado.ok && estado.mensagem ? (
        <Aviso tom="sucesso">{estado.mensagem}</Aviso>
      ) : null}

      <div>
        <Button type="submit" variant="secondary" disabled={enviando}>
          Alterar senha
        </Button>
      </div>
    </form>
  );
}
