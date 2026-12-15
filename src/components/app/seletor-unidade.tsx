"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { MapPin } from "lucide-react";

import { Select } from "@/components/ui/form";
import { Label } from "@/components/ui/form";

export type OpcaoUnidade = { id: string; nome: string };

/**
 * Filtro de unidade (admin_rede). É navegação secundária, nunca o botão
 * principal da tela.
 */
export function SeletorUnidade({
  unidades,
  valor,
  rotulo = "Unidade",
}: {
  unidades: OpcaoUnidade[];
  valor: string;
  rotulo?: string;
}) {
  const router = useRouter();
  const params = useSearchParams();

  function trocar(proximo: string) {
    const novos = new URLSearchParams(params.toString());
    novos.set("unidade", proximo);
    novos.delete("pagina");
    router.push(`?${novos.toString()}`, { scroll: false });
  }

  if (unidades.length <= 1) return null;

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="seletor-unidade" className="sr-only">
        {rotulo}
      </Label>
      <div className="flex items-center gap-2">
        <MapPin className="size-4 text-muted-foreground" />
        <div className="min-w-[220px]">
          <Select
            id="seletor-unidade"
            value={valor}
            onChange={(e) => trocar(e.target.value)}
          >
            {unidades.map((u) => (
              <option key={u.id} value={u.id}>
                {u.nome}
              </option>
            ))}
          </Select>
        </div>
      </div>
    </div>
  );
}
