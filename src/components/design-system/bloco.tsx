import type * as React from "react";

import { cn } from "@/lib/utils";

/**
 * Bloco de exemplo do design system: título (âncora), descrição de uso e
 * área de preview. Todo exemplo de componente/token vive dentro de um Bloco.
 * `nivel` cuida da hierarquia de headings: h3 (padrão) para blocos dentro de
 * uma seção (que é h2); h2 para blocos top-level da página.
 */
export function Bloco({
  id,
  titulo,
  descricao,
  children,
  className,
  nivel = 3,
}: {
  id: string;
  titulo: string;
  descricao: string;
  children: React.ReactNode;
  className?: string;
  nivel?: 2 | 3;
}) {
  const Titulo = nivel === 2 ? "h2" : "h3";

  return (
    <section id={id} className="scroll-mt-24">
      <div className="mb-3">
        <Titulo className="text-lg font-semibold tracking-[-0.01em]">
          {titulo}
        </Titulo>
        <p className="mt-1 max-w-[70ch] text-sm text-muted-foreground">
          {descricao}
        </p>
      </div>
      <div
        className={cn(
          "rounded-card border border-divider bg-surface p-5 shadow-card",
          className,
        )}
      >
        {children}
      </div>
    </section>
  );
}
