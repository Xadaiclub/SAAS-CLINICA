"use client";

import { useEffect, useState } from "react";
import { CircleCheck, Info } from "lucide-react";

type AvisoToast = {
  id: number;
  mensagem: string;
  tom: "sucesso" | "info" | "erro";
};

let avisos: AvisoToast[] = [];
const ouvintes = new Set<(proximo: AvisoToast[]) => void>();

function avisarTodos() {
  for (const ouvir of ouvintes) ouvir([...avisos]);
}

export function toast(
  mensagem: string,
  tom: AvisoToast["tom"] = "sucesso",
) {
  const aviso = { id: Date.now() + Math.random(), mensagem, tom };
  avisos = [...avisos, aviso];
  avisarTodos();
  setTimeout(() => {
    avisos = avisos.filter((item) => item.id !== aviso.id);
    avisarTodos();
  }, 4200);
}

export function Toaster() {
  const [fila, setFila] = useState<AvisoToast[]>([]);

  useEffect(() => {
    ouvintes.add(setFila);
    return () => {
      ouvintes.delete(setFila);
    };
  }, []);

  if (fila.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-6 left-1/2 z-[60] flex w-[min(92vw,26rem)] -translate-x-1/2 flex-col gap-2"
    >
      {fila.map((aviso) => (
        <div
          key={aviso.id}
          className="flex items-center gap-2.5 rounded-card bg-[#1f2a2e] px-4 py-3 text-sm text-white shadow-overlay entrar"
        >
          {aviso.tom === "sucesso" ? (
            <CircleCheck className="size-4 shrink-0 text-[#7fd1bd]" />
          ) : (
            <Info className="size-4 shrink-0 text-[#a9c8d6]" />
          )}
          <p>{aviso.mensagem}</p>
        </div>
      ))}
    </div>
  );
}
