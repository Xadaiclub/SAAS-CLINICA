import type * as React from "react";

import { cn } from "@/lib/utils";

/**
 * Tabela sem bordas verticais: só uma linha divisória discreta entre linhas.
 * Em telas pequenas use `TabelaRolavel` para manter o alvo de toque.
 */
export function TabelaRolavel({ className, children }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "scroll-fino w-full overflow-x-auto [scrollbar-width:thin]",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Tabela({ className, ...props }: React.ComponentProps<"table">) {
  return (
    <table
      className={cn("w-full min-w-[640px] border-collapse text-sm", className)}
      {...props}
    />
  );
}

export function THead({ className, ...props }: React.ComponentProps<"thead">) {
  return <thead className={cn("text-left", className)} {...props} />;
}

export function TR({
  className,
  ...props
}: React.ComponentProps<"tr">) {
  return <tr className={cn("transition-colors hover:bg-muted/60", className)} {...props} />;
}

export function TH({ className, ...props }: React.ComponentProps<"th">) {
  return (
    <th
      className={cn(
        "border-b border-divider px-4 py-3 text-[12px] font-medium tracking-[0.04em] text-muted-foreground uppercase",
        className,
      )}
      {...props}
    />
  );
}

export function TD({ className, ...props }: React.ComponentProps<"td">) {
  return (
    <td
      className={cn("border-b border-divider px-4 py-4 align-middle", className)}
      {...props}
    />
  );
}
