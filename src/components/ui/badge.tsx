import type * as React from "react";

import { cn } from "@/lib/utils";

type Tom = "neutro" | "sucesso" | "alerta" | "erro" | "info" | "destaque";

const toms: Record<Tom, string> = {
  neutro: "bg-muted text-muted-foreground",
  sucesso: "bg-success-soft text-success",
  alerta: "bg-warning-soft text-warning",
  erro: "bg-destructive-soft text-destructive",
  info: "bg-info-soft text-info",
  destaque: "bg-primary-soft text-primary-soft-foreground",
};

export function Badge({
  tom = "neutro",
  className,
  ...props
}: React.ComponentProps<"span"> & { tom?: Tom }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-control px-2 py-1 text-[12px] font-medium tracking-[0.01em]",
        toms[tom],
        className,
      )}
      {...props}
    />
  );
}

export function Dot({ tom = "neutro" }: { tom?: Tom }) {
  const cores: Record<Tom, string> = {
    neutro: "bg-muted-foreground/60",
    sucesso: "bg-success",
    alerta: "bg-warning",
    erro: "bg-destructive",
    info: "bg-info",
    destaque: "bg-primary",
  };
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block size-1.5 rounded-full", cores[tom])}
    />
  );
}
