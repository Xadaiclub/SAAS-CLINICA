"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

import { Button } from "@/components/ui/button";

/**
 * LGPD na prática: os dados aparecem mascarados; quem precisa ligar
 * clica em "Revelar" e usa. Nada fica exposto em listas.
 */
export function RevelarContato({
  valor,
  mascarado,
  rotulo,
}: {
  valor: string;
  mascarado: string;
  rotulo: string;
}) {
  const [aberto, setAberto] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div>
        <p className="text-[12px] tracking-[0.04em] text-muted-foreground uppercase">
          {rotulo}
        </p>
        <p className="mt-0.5 text-sm font-medium">
          {aberto ? valor : mascarado}
        </p>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setAberto((v) => !v)}
        aria-pressed={aberto}
      >
        {aberto ? <EyeOff /> : <Eye />}
        {aberto ? "Ocultar" : "Revelar"}
      </Button>
    </div>
  );
}
