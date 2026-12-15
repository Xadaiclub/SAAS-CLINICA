"use client";

import { useActionState } from "react";

import { gerarLinkAcesso } from "@/lib/actions/acesso";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { Aviso } from "@/components/ui/feedback";
import type { EstadoAcao } from "@/components/ui/form-dialog";

/**
 * Gera link de acesso (redefinição) para o usuário — o link aparece em campo
 * readOnly para o admin copiar e enviar por fora (WhatsApp etc.).
 */
export function GerarLinkAcesso({ usuarioId, nome }: { usuarioId: string; nome: string }) {
  const [estado, formAction, enviando] = useActionState(
    gerarLinkAcesso,
    {} as EstadoAcao,
  );
  const link = estado.ok
    ? /(\/definir-senha\?token=[^\s—]+)/.exec(estado.mensagem ?? "")?.[1]
    : null;

  return (
    <form action={formAction} className="flex flex-col items-end gap-2">
      <input type="hidden" name="usuarioId" value={usuarioId} />
      <Button type="submit" variant="ghost" size="sm" disabled={enviando}>
        Gerar link de acesso
      </Button>

      {estado.erro ? (
        <p className="max-w-[320px] text-[13px] text-destructive">{estado.erro}</p>
      ) : null}
      {link ? (
        <div className="flex w-full flex-col gap-1.5">
          <Field label={`Link de ${nome} (válido 48 h)`} htmlFor={`link-${usuarioId}`}>
            <Input id={`link-${usuarioId}`} readOnly value={link} className="text-[12px]" onFocus={(e) => e.target.select()} />
          </Field>
        </div>
      ) : null}
    </form>
  );
}
