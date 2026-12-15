"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import type * as React from "react";

import { Button, type ButtonProps } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescricao,
  DialogTitulo,
} from "@/components/ui/dialog";
import { Aviso } from "@/components/ui/feedback";
import { toast } from "@/components/ui/toast";

export type EstadoAcao = {
  ok?: boolean;
  erro?: string;
  mensagem?: string;
  /** Sucesso com ressalva (ex.: conflito de agenda) — mantém o dialog aberto para leitura. */
  aviso?: string;
};

type Props = {
  acao: (estado: EstadoAcao, formData: FormData) => Promise<EstadoAcao>;
  rotuloBotao: string;
  titulo: string;
  descricao?: string;
  children: React.ReactNode;
  rotuloSubmit?: string;
  largura?: string;
  /** Usado quando a navegação já vem com a intenção de criar (ex.: ?novo=1). */
  abrirAutomaticamente?: boolean;
  /** Ícone opcional no botão de abertura (ex.: <Pencil /> no Editar). */
  icone?: React.ReactNode;
  /** Mantém o dialog aberto no sucesso — para ações cujo resultado (ex.: link de convite) precisa ser copiado. */
  manterAbertoNoSucesso?: boolean;
} & Omit<ButtonProps, "children">;

/**
 * Diálogo de formulário reutilizável. O botão de abertura é secundário
 * (ghost/outline) — o primary fica fora do diálogo, na tela.
 */
export function FormDialog({
  acao,
  rotuloBotao,
  titulo,
  descricao,
  children,
  rotuloSubmit = "Salvar",
  largura = "max-w-lg",
  variant = "secondary",
  size = "md",
  abrirAutomaticamente = false,
  icone,
  manterAbertoNoSucesso = false,
  ...propsBotao
}: Props) {
  const [aberto, setAberto] = useState(abrirAutomaticamente);
  const [estado, formAction, enviando] = useActionState(acao, {} as EstadoAcao);
  // Resultado a APRESENTAR — separado do `estado` para que reabrir o dialog
  // depois de um sucesso não exiba o resultado antigo nem esconda o submit
  // (bug real: admin não conseguia convidar duas pessoas seguidas).
  const [apresentacao, setApresentacao] = useState<EstadoAcao | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();
  // Guarda anti-loop: `estado.ok` persiste após o sucesso e `router` muda de
  // identidade depois do próprio refresh — sem este guard, o efeito volta a
  // disparar refresh() a cada troca de instância do router (~1s, em loop).
  const estadoTratado = useRef<EstadoAcao | null>(null);

  // Sucesso com ressalva (aviso) fica aberto para leitura — igual a
  // manterAbertoNoSucesso (ex.: link de convite).
  // `resultado` é SEMPRE a apresentação local — nunca cai no `estado` velho
  // do useActionState (que persiste após o fechamento e, se fosse renderizado
  // na reabertura, escondia o submit e mostrava sucesso fantasma).
  const resultado = apresentacao;
  const manter = manterAbertoNoSucesso || Boolean(resultado?.aviso);

  useEffect(() => {
    if (!estado.ok || estado === estadoTratado.current) return;
    estadoTratado.current = estado;
    // O fechamento é intencional (estado derivado do servidor; com `manter`
    // o resultado fica visível para cópia/leitura).
    /* eslint-disable react-hooks/set-state-in-effect -- fechamento intencional: estado vem do servidor; toast dá o feedback pós-fechamento */
    if (!manter) {
      // Feedback pós-fechamento: o toast carrega a mensagem de sucesso.
      if (estado.mensagem) toast(estado.mensagem, "sucesso");
      setAberto(false);
    } else {
      setApresentacao(estado);
    }
    /* eslint-enable react-hooks/set-state-in-effect */
    formRef.current?.reset();
    // Com `manter` o refresh fica para o fechamento do dialog:
    // refresh remonta o componente cliente e o resultado (estado local) se perderia.
    if (!manter) router.refresh();
  }, [estado, router, manter]);

  return (
    <Dialog
      open={aberto}
      onOpenChange={(v) => {
        setAberto(v);
        if (!v) {
          // Ao fechar depois de um sucesso, atualiza a lista por trás e limpa
          // a apresentação — a reabertura começa limpa.
          if (estado.ok) router.refresh();
          setApresentacao(null);
          estadoTratado.current = null;
        }
      }}
    >
      <Button variant={variant} size={size} onClick={() => setAberto(true)} {...propsBotao}>
        {icone}
        {rotuloBotao}
      </Button>
      <DialogContent className={largura}>
        <DialogTitulo>{titulo}</DialogTitulo>
        {descricao ? <DialogDescricao>{descricao}</DialogDescricao> : null}

        <form ref={formRef} action={formAction} className="mt-6 flex flex-col gap-4">
          {children}

          {estado.erro ? (
            <Aviso tom="erro" titulo="Não foi possível salvar">
              {estado.erro}
            </Aviso>
          ) : null}
          {estado.ok && estado.mensagem && manter ? (
            <Aviso tom="sucesso" titulo="Pronto!">
              {estado.mensagem}
            </Aviso>
          ) : null}
          {resultado?.ok && resultado.mensagem && manter ? (
            <Aviso tom="sucesso" titulo="Pronto!">
              {resultado.mensagem}
            </Aviso>
          ) : null}
          {resultado?.ok && resultado.aviso ? (
            <Aviso tom="alerta" titulo="Atenção">
              {resultado.aviso}
            </Aviso>
          ) : null}

          <div className="mt-2 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <DialogClose asChild>
              <Button type="button" variant="ghost" size="md">
                {resultado?.ok ? "Fechar" : "Cancelar"}
              </Button>
            </DialogClose>
            {!resultado?.ok ? (
              <Button type="submit" variant="primary" size="md" disabled={enviando}>
                {enviando ? <Loader2 className="animate-spin" /> : null}
                {rotuloSubmit}
              </Button>
            ) : null}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
