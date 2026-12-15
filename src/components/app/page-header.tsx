import type * as React from "react";

import { cn } from "@/lib/utils";

/**
 * Cabeçalho padrão das telas.
 * `acaoPrimaria` é o único botão de destaque da tela; o resto é secundário.
 */
export function CabecalhoPagina({
  titulo,
  descricao,
  acaoPrimaria,
  acoesSecundarias,
  className,
}: {
  titulo: string;
  descricao?: string;
  acaoPrimaria?: React.ReactNode;
  acoesSecundarias?: React.ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between",
        className,
      )}
    >
      <div className="min-w-0 max-w-[60ch]">
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-foreground">
          {titulo}
        </h1>
        {descricao ? (
          <p className="mt-2 text-sm text-muted-foreground">{descricao}</p>
        ) : null}
        {acoesSecundarias ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {acoesSecundarias}
          </div>
        ) : null}
      </div>
      {acaoPrimaria ? <div className="shrink-0">{acaoPrimaria}</div> : null}
    </header>
  );
}

/** Indicador discreto: número + rótulo, sem gráficos chamativos. */
export function Indicador({
  rotulo,
  valor,
  observacao,
  tom = "neutro",
}: {
  rotulo: string;
  valor: string;
  observacao?: string;
  tom?: "neutro" | "sucesso" | "alerta" | "erro";
}) {
  const cor =
    tom === "sucesso"
      ? "text-success"
      : tom === "alerta"
        ? "text-warning"
        : tom === "erro"
          ? "text-destructive"
          : "text-foreground";

  return (
    <div className="flex flex-col gap-1">
      <p className="text-[12px] tracking-[0.04em] text-muted-foreground uppercase">
        {rotulo}
      </p>
      <p className={cn("text-2xl font-semibold tracking-[-0.02em]", cor)}>
        {valor}
      </p>
      {observacao ? (
        <p className="text-[13px] text-muted-foreground">{observacao}</p>
      ) : null}
    </div>
  );
}
