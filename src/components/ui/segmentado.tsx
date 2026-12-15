"use client";

import Link from "next/link";

import { cn } from "@/lib/utils";

export type Segmento = { valor: string; rotulo: string; href: string };

/** Alternador (dia/semana) — é navegação, não ação primária. */
export function Segmentado({
  segmentos,
  ativo,
  ariaRotulo,
  className,
}: {
  segmentos: Segmento[];
  ativo: string;
  ariaRotulo: string;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaRotulo}
      className={cn(
        "inline-flex items-center gap-1 rounded-control bg-muted p-1",
        className,
      )}
    >
      {segmentos.map((seg) => {
        const selecionado = seg.valor === ativo;
        return (
          <Link
            key={seg.valor}
            role="tab"
            aria-selected={selecionado}
            href={seg.href}
            className={cn(
              "flex min-h-9 items-center rounded-[6px] px-3 text-sm font-medium transition-colors",
              selecionado
                ? "bg-primary-soft text-primary-soft-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {seg.rotulo}
          </Link>
        );
      })}
    </div>
  );
}
