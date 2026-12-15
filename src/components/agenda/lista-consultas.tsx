import Link from "next/link";
import { MoreHorizontal, Phone } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { EstadoVazio } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import {
  Dropdown,
  DropdownConteudo,
  DropdownItem,
  DropdownSeparador,
  DropdownTrigger,
} from "@/components/ui/dropdown-menu";
import { horaCurta } from "@/lib/format";
import type { AgendamentoDetalhe } from "@/lib/data/agenda";
import {
  cancelarConsulta,
  confirmarConsulta,
} from "@/lib/actions/agendamentos";

const tomStatus: Record<string, "neutro" | "sucesso" | "alerta" | "erro" | "destaque"> = {
  agendado: "destaque",
  confirmado: "sucesso",
  atendido: "neutro",
  faltou: "alerta",
  cancelado: "erro",
};

export function ListaConsultas({
  itens,
  vazioTitulo = "Nenhuma consulta hoje",
  vazioDescricao = "Aproveite para revisar os retornos pendentes ou confirmar a agenda de amanhã.",
  podeConfirmar = false,
  limite,
  horarioApos,
}: {
  itens: AgendamentoDetalhe[];
  vazioTitulo?: string;
  vazioDescricao?: string;
  podeConfirmar?: boolean;
  limite?: number;
  horarioApos?: boolean;
}) {
  const visiveis = limite ? itens.slice(0, limite) : itens;

  if (visiveis.length === 0) {
    return <EstadoVazio titulo={vazioTitulo} descricao={vazioDescricao} />;
  }

  return (
    <ul className="flex flex-col">
      {visiveis.map((item) => (
        <li
          key={item.id}
          className="flex items-center gap-4 border-b border-divider px-6 py-4 last:border-b-0"
        >
          <div className="w-[68px] shrink-0">
            <p className="text-base font-semibold tracking-[-0.01em]">
              {horaCurta(item.iniciaEm)}
            </p>
            <p className="text-[12px] text-muted-foreground">
              {item.duracaoMinutos} min
            </p>
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{item.pacienteNome}</p>
            <p className="truncate text-[13px] text-muted-foreground">
              {item.profissionalNome} · {item.profissionalEspecialidade}
              {item.unidadeNome ? ` · ${item.unidadeNome}` : ""}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Badge tom={tomStatus[item.status] ?? "neutro"}>
              {rotuloStatus(item.status)}
            </Badge>

            {horarioApos ? (
              <span className="hidden text-[12px] text-muted-foreground sm:inline">
                {horaCurta(item.iniciaEm)}
              </span>
            ) : null}

            {podeConfirmar ? (
              <Dropdown>
                <DropdownTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Mais ações para esta consulta"
                  >
                    <MoreHorizontal />
                  </Button>
                </DropdownTrigger>
                <DropdownConteudo>
                  <DropdownItem asChild>
                    <Link href={`/pacientes/${item.pacienteId}`}>
                      <Phone />
                      Ver paciente
                    </Link>
                  </DropdownItem>
                  <DropdownSeparador />
                  {item.status === "agendado" ? (
                    <form action={confirmarConsulta}>
                      <input type="hidden" name="agendamentoId" value={item.id} />
                      <DropdownItem asChild>
                        <button type="submit">Confirmar presença</button>
                      </DropdownItem>
                    </form>
                  ) : null}
                  {item.status !== "cancelado" && item.status !== "atendido" ? (
                    <form action={cancelarConsulta}>
                      <input type="hidden" name="agendamentoId" value={item.id} />
                      <DropdownItem asChild>
                        <button type="submit" className="text-destructive">
                          Cancelar consulta
                        </button>
                      </DropdownItem>
                    </form>
                  ) : null}
                </DropdownConteudo>
              </Dropdown>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}

function rotuloStatus(status: string): string {
  const mapa: Record<string, string> = {
    agendado: "Agendado",
    confirmado: "Confirmado",
    atendido: "Atendido",
    faltou: "Faltou",
    cancelado: "Cancelado",
  };
  return mapa[status] ?? status;
}


