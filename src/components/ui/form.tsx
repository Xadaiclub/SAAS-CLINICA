import type * as React from "react";

import { cn } from "@/lib/utils";

const controleBase =
  "w-full rounded-control bg-surface text-foreground shadow-card placeholder:text-[#8b9aa0] outline-offset-2 focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      className={cn(controleBase, "min-h-11 px-3 text-sm", className)}
      {...props}
    />
  );
}

export function Textarea({
  className,
  ...props
}: React.ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(controleBase, "min-h-24 px-3 py-2.5 text-sm", className)}
      {...props}
    />
  );
}

export function Select({
  className,
  ...props
}: React.ComponentProps<"select">) {
  return (
    <div className="relative">
      <select
        className={cn(
          controleBase,
          "min-h-11 appearance-none px-3 pr-9 text-sm",
          className,
        )}
        {...props}
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      >
        <path d="M6 8l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

export function Label({
  className,
  ...props
}: React.ComponentProps<"label">) {
  return (
    <label
      className={cn("text-sm font-medium text-foreground", className)}
      {...props}
    />
  );
}

/** Linha de formulário: rótulo + campo + ajuda. */
export function Field({
  label,
  htmlFor,
  ajuda,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  ajuda?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {ajuda ? <p className="text-[13px] text-muted-foreground">{ajuda}</p> : null}
    </div>
  );
}
