"use client";

import { Button } from "@/components/ui/button";
import { EstadoErro } from "@/components/ui/feedback";

export default function ErroDaTela({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <EstadoErro
      titulo="Não conseguimos carregar esta tela"
      descricao="A conexão com o banco da clínica falhou por um instante. Tente de novo — se continuar, avise o gestor da unidade."
      acao={
        <Button type="button" variant="primary" size="md" onClick={reset}>
          Tentar de novo
        </Button>
      }
    />
  );
}
