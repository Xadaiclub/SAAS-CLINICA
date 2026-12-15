import { CalendarPlus } from "lucide-react";

import { Indicador } from "@/components/app/page-header";
import { Bloco } from "@/components/design-system/bloco";
import { Badge, Dot } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const VARIANTES = [
  {
    variant: "primary" as const,
    uso: "AÇÃO PRIMÁRIA — a única da tela (verde clínico)",
  },
  { variant: "secondary" as const, uso: "Ação secundária padrão (superfície)" },
  {
    variant: "neutral" as const,
    uso: "Neutro: preenchimento discreto, destaque zero (filtros, ações de pouco peso)",
  },
  { variant: "ghost" as const, uso: "Ação terciária: navegação, abrir/ver" },
  { variant: "soft" as const, uso: "Destaque suave em fundo primary-soft" },
  { variant: "destructive" as const, uso: "Ações que descartam algo" },
  { variant: "link" as const, uso: "Ação inline com aparência de link" },
];

const TOMS_BADGE = [
  { tom: "neutro" as const, uso: "Metadado neutro (autor, status comum)" },
  { tom: "sucesso" as const, uso: "Estado positivo (confirmado, compareceu)" },
  { tom: "destaque" as const, uso: "Destaque clínico (receita, avulsa)" },
  { tom: "info" as const, uso: "Informação (atestado)" },
  { tom: "alerta" as const, uso: "Atenção (alergias, falta)" },
  { tom: "erro" as const, uso: "Estado negativo" },
];

/** Catálogo de ações e marcadores. */
export function SecaoBotoes() {
  return (
    <>
      <h2 className="text-base font-semibold">Botões e badges</h2>
      <p className="mt-1 max-w-[70ch] text-sm text-muted-foreground">
        A hierarquia de ação é o coração do 60/30/10: um verde por tela, todo o
        resto secundário.
      </p>
      <div className="mt-4 flex flex-col gap-6">
        <Bloco
          id="botoes-variantes"
          titulo="Button — variantes"
          descricao="variant define o peso da ação; a ordem abaixo é a hierarquia."
        >
          <div className="flex flex-col gap-3">
            {VARIANTES.map((v) => (
              <div key={v.variant} className="flex flex-wrap items-center gap-4">
                <Button variant={v.variant}>Ação</Button>
                <div>
                  <p className="text-sm font-medium">{v.variant}</p>
                  <p className="text-[13px] text-muted-foreground">{v.uso}</p>
                </div>
              </div>
            ))}
          </div>
        </Bloco>

        <Bloco
          id="botoes-tamanhos"
          titulo="Button — tamanhos, ícone e asChild"
          descricao="sm para linhas densas, md padrão, lg para o header, icon só com aria-label."
        >
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" size="sm">
              sm
            </Button>
            <Button variant="secondary" size="md">
              md (padrão)
            </Button>
            <Button variant="secondary" size="lg">
              lg
            </Button>
            <Button variant="secondary" size="icon" aria-label="Agendar">
              <CalendarPlus />
            </Button>
            <Button variant="secondary" size="md">
              <CalendarPlus />
              Com ícone
            </Button>
            <Button variant="neutral" size="md">
              neutro
            </Button>
            <Button asChild variant="ghost" size="md">
              <a href="#botoes-variantes">asChild com link</a>
            </Button>
          </div>
        </Bloco>

        <Bloco
          id="badges"
          titulo="Badge — estados (nunca cor-sozinha)"
          descricao="Badge comunica ESTADO; para valores, mantenha o texto do valor dentro dele (chips da ficha clínica)."
        >
          <div className="flex flex-col gap-3">
            {TOMS_BADGE.map((b) => (
              <div key={b.tom} className="flex flex-wrap items-center gap-4">
                <Badge tom={b.tom}>{b.tom}</Badge>
                <p className="text-[13px] text-muted-foreground">{b.uso}</p>
              </div>
            ))}
          </div>
        </Bloco>

        <Bloco
          id="dot"
          titulo="Dot"
          descricao="Ponto de cor para acompanhamento discreto (legenda, tabela)."
        >
          <div className="flex items-center gap-6">
            {(["neutro", "sucesso", "alerta", "erro", "info", "destaque"] as const).map(
              (tom) => (
                <span key={tom} className="flex items-center gap-1.5 text-sm">
                  <Dot tom={tom} />
                  {tom}
                </span>
              ),
            )}
          </div>
        </Bloco>

        <Bloco
          id="indicador"
          titulo="Indicador"
          descricao="Número + rótulo, sem gráficos — para cabecalhos e resumos."
        >
          <div className="flex flex-wrap gap-10">
            <Indicador rotulo="Consultas hoje" valor="12" observacao="3 confirmadas" />
            <Indicador rotulo="Ocupação" valor="86%" tom="sucesso" />
            <Indicador rotulo="Faltas" valor="4" tom="alerta" observacao="Semana atual" />
          </div>
        </Bloco>
      </div>
    </>
  );
}
