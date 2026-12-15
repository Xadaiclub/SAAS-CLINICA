import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EstadoVazio } from "@/components/ui/feedback";
import type { FichaClinica } from "@/lib/data/prontuario";

type Props = {
  ficha: FichaClinica;
  /** Slot do botão Editar — só entra para quem tem prontuario.ficha_editar. */
  acaoEditar?: ReactNode;
};

/** Ficha clínica resumida — spec §5.2. Server-safe: só exibição. */
export function FichaClinicaCard({ ficha, acaoEditar }: Props) {
  const grupos = [
    { titulo: "Alergias", itens: ficha.alergias, tom: "alerta" as const },
    {
      titulo: "Condições crônicas",
      itens: ficha.condicoesCronicas,
      tom: "neutro" as const,
    },
    {
      titulo: "Medicações contínuas",
      itens: ficha.medicacoesContinuas,
      tom: "info" as const,
    },
  ];
  const vazia = grupos.every((grupo) => grupo.itens.length === 0);

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Ficha clínica</CardTitle>
          <CardDescription>
            Alergias, condições crônicas e medicações de uso contínuo.
          </CardDescription>
        </div>
        <div className="ml-auto">{acaoEditar}</div>
      </CardHeader>
      <CardContent>
        {vazia ? (
          <EstadoVazio
            titulo="Ficha clínica ainda sem registros"
            descricao="O médico pode preencher alergias, condições crônicas e medicações pelo botão Editar."
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-3">
            {grupos.map((grupo) => (
              <div key={grupo.titulo}>
                <p className="text-[12px] tracking-[0.04em] text-muted-foreground uppercase">
                  {grupo.titulo}
                </p>
                {grupo.itens.length === 0 ? (
                  <p className="mt-2 text-sm text-muted-foreground">—</p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {grupo.itens.map((item) => (
                      <Badge key={item} tom={grupo.tom} className="rounded-full">
                        {item}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
