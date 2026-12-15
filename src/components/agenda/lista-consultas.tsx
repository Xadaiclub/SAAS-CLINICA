"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { MoreHorizontal, Phone } from "lucide-react";
import { useTransition } from "react";

import { Badge } from "@/components/ui/badge";
import { EstadoVazio } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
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
  cancelarConsultaMarcada,
  confirmarPresenca,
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
  const roteador = useRouter();
  const [pendenteId, iniciarTransicao] = useTransition();

  const visiveis = limite ? itens.slice(0, limite) : itens;

  /**
   * Action chamada PROGRAMATICAMENTE (startTransition): o submit de form
   * dentro do dropdown do Radix morre na corrida entre o desmonte do menu
   * e o envio da action — com a chamada direta, o clique de verdade sempre
   * dispara. Feedback via toast + refresh da lista.
   */
  function executar(id: string, acao: "confirmar" | "cancelar") {
    iniciarTransicao(async () => {
      try {
        if (acao === "confirmar") {
          await confirmarPresenca(id);
          toast("Consulta confirmada com o paciente.", "sucesso");
        } else {
          await cancelarConsultaMarcada(id);
          toast("Consulta cancelada. O horário já está livre.", "sucesso");
        }
        roteador.refresh();
      } catch (falha) {
        toast(
          falha instanceof Error
            ? falha.message
            : "Não foi possível atualizar a consulta.",
          "erro",
        );
      }
    });
  }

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
                    <button
                      type="button"
                      onClick={() => executar(item.id, "confirmar")}
                      disabled={pendenteId !== null}
                      className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-control px-3 text-sm outline-offset-0 focus:bg-muted focus:outline-none [&_svg]:size-4 [&_svg]:text-muted-foreground"
                    >
                      {pendenteId === item.id ? "Confirmando…" : "Confirmar presença"}
                    </button>
                  ) : null}
                  {item.status !== "cancelado" && item.status !== "atendido" ? (
                    <button
                      type="button"
                      onClick={() => executar(item.id, "cancelar")}
                      disabled={pendenteId !== null}
                      className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-control px-3 text-sm text-destructive outline-offset-0 focus:bg-muted focus:outline-none"
                    >
                      {pendenteId === item.id ? "Cancelando…" : "Cancelar consulta"}
                    </button>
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
