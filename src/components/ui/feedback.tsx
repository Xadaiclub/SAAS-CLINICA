import type * as React from "react";
import { AlertTriangle, CircleCheck, Info } from "lucide-react";

import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton rounded-control", className)} />;
}

/** Estado vazio: sempre diz o que fazer a seguir. Variante compacta para cards secundários. */
export function EstadoVazio({
  titulo,
  descricao,
  acao,
  icone: Icone,
  compacto = false,
}: {
  titulo: string;
  descricao: string;
  acao?: React.ReactNode;
  icone?: React.ComponentType<{ className?: string }>;
  compacto?: boolean;
}) {
  if (compacto) {
    return (
      <div className="px-6 py-4">
        <p className="text-sm font-medium">{titulo}</p>
        <p className="mt-0.5 text-[13px] text-muted-foreground">{descricao}</p>
        {acao ? <div className="mt-2">{acao}</div> : null}
      </div>
    );
  }
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
      {Icone ? (
        <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <Icone className="size-5" />
        </span>
      ) : null}
      <div className="max-w-[38ch]">
        <p className="text-base font-medium">{titulo}</p>
        <p className="mt-1 text-sm text-muted-foreground">{descricao}</p>
      </div>
      {acao ? <div className="mt-1">{acao}</div> : null}
    </div>
  );
}

/** Mensagem de erro com próximo passo. */
export function EstadoErro({
  titulo = "Não conseguimos carregar agora",
  descricao,
  acao,
}: {
  titulo?: string;
  descricao: string;
  acao?: React.ReactNode;
}) {
  return (
    <div className="rounded-card bg-destructive-soft px-6 py-5">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 size-5 text-destructive" />
        <div className="max-w-[52ch]">
          <p className="text-sm font-medium text-destructive">{titulo}</p>
          <p className="mt-1 text-sm text-destructive/85">{descricao}</p>
          {acao ? <div className="mt-4">{acao}</div> : null}
        </div>
      </div>
    </div>
  );
}

export function Aviso({
  tom = "info",
  titulo,
  children,
  className,
}: {
  tom?: "info" | "erro" | "alerta" | "sucesso";
  titulo?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const estilos = {
    info: "bg-info-soft text-info",
    erro: "bg-destructive-soft text-destructive",
    alerta: "bg-warning-soft text-warning",
    sucesso: "bg-success-soft text-success",
  } as const;
  const Icone = tom === "erro" ? AlertTriangle : tom === "sucesso" ? CircleCheck : Info;

  return (
    <div
      role={tom === "erro" ? "alert" : "status"}
      className={cn("rounded-card px-4 py-3 text-sm", estilos[tom], className)}
    >
      <div className="flex items-start gap-2.5">
        <Icone className="mt-0.5 size-4 shrink-0" />
        <div>
          {titulo ? <p className="font-medium">{titulo}</p> : null}
          <div className={titulo ? "mt-0.5 opacity-90" : "opacity-95"}>{children}</div>
        </div>
      </div>
    </div>
  );
}

export function EstadoCarregandoLista({ linhas = 4 }: { linhas?: number }) {
  return (
    <div className="flex flex-col gap-3 px-6 py-6">
      {Array.from({ length: linhas }).map((_, i) => (
        <div key={i} className="flex items-center gap-4">
          <Skeleton className="size-10 rounded-full" />
          <Skeleton className="h-4 w-44" />
          <Skeleton className="ml-auto h-4 w-24" />
        </div>
      ))}
    </div>
  );
}
