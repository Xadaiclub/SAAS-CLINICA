import { Bloco } from "@/components/design-system/bloco";

const CORES_BASE = [
  { token: "--background", uso: "Fundo da aplicação (60% da regra)" },
  { token: "--surface", uso: "Superfície de cards (30%)" },
  { token: "--foreground", uso: "Texto principal" },
  { token: "--muted", uso: "Preenchimentos discretos, hover" },
  { token: "--muted-foreground", uso: "Texto secundário" },
  { token: "--divider", uso: "Linhas de separação (bordas de lista)" },
];

const CORES_ACAO = [
  { token: "--primary", uso: "AÇÃO PRIMÁRIA — única por tela" },
  { token: "--primary-hover", uso: "Hover da ação primária" },
  { token: "--primary-foreground", uso: "Texto sobre o primary" },
  { token: "--primary-soft", uso: "Fundo de destaque suave (badge)" },
  { token: "--primary-soft-foreground", uso: "Texto sobre o soft" },
];

const CORES_SIDEBAR = [
  { token: "--sidebar", uso: "Fundo do menu lateral (grafite)" },
  { token: "--sidebar-hover", uso: "Hover dos itens do menu" },
  { token: "--sidebar-foreground", uso: "Texto dos itens" },
  { token: "--sidebar-muted", uso: "Texto secundário do menu" },
];

const CORES_ESTADO = [
  { token: "--success", uso: "Sucesso (texto)" },
  { token: "--success-soft", uso: "Sucesso (fundo de aviso/badge)" },
  { token: "--warning", uso: "Atenção (texto)" },
  { token: "--warning-soft", uso: "Atenção (fundo) — alergias da ficha" },
  { token: "--destructive", uso: "Erro/destrutivo (texto)" },
  { token: "--destructive-soft", uso: "Erro (fundo)" },
  { token: "--info", uso: "Informação (texto)" },
  { token: "--info-soft", uso: "Informação (fundo de aviso)" },
];

function Swatch({
  token,
  uso,
}: {
  token: string;
  uso: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span
        className="size-10 shrink-0 rounded-control border border-divider"
        style={{ backgroundColor: `var(${token})` }}
      />
      <div className="min-w-0">
        <p className="text-sm font-medium">{token}</p>
        <p className="text-[13px] text-muted-foreground">{uso}</p>
      </div>
    </div>
  );
}

function BlocoCores({
  id,
  titulo,
  descricao,
  cores,
}: {
  id: string;
  titulo: string;
  descricao: string;
  cores: { token: string; uso: string }[];
}) {
  return (
    <Bloco id={id} titulo={titulo} descricao={descricao}>
      <div className="grid gap-3 sm:grid-cols-3">
        {cores.map((cor) => (
          <Swatch key={cor.token} {...cor} />
        ))}
      </div>
    </Bloco>
  );
}

/** Referência viva dos tokens: os swatches leem var(--token) — mudar
 * globals.css atualiza esta tela automaticamente. */
export function SecaoTokens() {
  return (
    <>
      <h2 className="text-base font-semibold">Tokens</h2>
      <p className="mt-1 max-w-[70ch] text-sm text-muted-foreground">
        Fonte única: <code>globals.css</code>. Nenhum hex nas telas — os
        componentes usam classes utilitárias (<code>bg-primary</code>,{" "}
        <code>text-muted-foreground</code>) mapeadas em <code>@theme inline</code>.
      </p>
      <div className="mt-4 flex flex-col gap-6">
        <BlocoCores
          id="cores"
          titulo="Cores base"
          descricao="A base 60/30/10: fundo quente, superfícies brancas e o verde clínico só onde importa."
          cores={CORES_BASE}
        />
        <BlocoCores
          id="cores-acao"
          titulo="Cores de ação"
          descricao="O verde clínico é a única cor de ação primária; o soft serve badges e destaques suaves."
          cores={CORES_ACAO}
        />
        <BlocoCores
          id="cores-sidebar"
          titulo="Sidebar"
          descricao="O menu em grafite — contraste invertido em relação ao conteúdo."
          cores={CORES_SIDEBAR}
        />
        <BlocoCores
          id="cores-estado"
          titulo="Cores de estado"
          descricao="Semânticas discretas: sempre em par (texto + fundo soft). Nunca cor-sozinha — o badge carrega texto."
          cores={CORES_ESTADO}
        />
        <Bloco
          id="raios-sombras"
          titulo="Raios e sombras"
          descricao="Dois raios e duas sombras — nada além disso."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-card border border-divider p-4 shadow-card">
              <p className="text-sm font-medium">rounded-card · 12px</p>
              <p className="text-[13px] text-muted-foreground">
                Cards, overlays e blocos de conteúdo
              </p>
            </div>
            <div className="rounded-control border border-divider p-4">
              <p className="text-sm font-medium">rounded-control · 8px</p>
              <p className="text-[13px] text-muted-foreground">
                Botões, inputs, swatches e controles
              </p>
            </div>
            <div className="rounded-card p-4 shadow-card bg-surface border border-divider">
              <p className="text-sm font-medium">shadow-card · 1–2px</p>
              <p className="text-[13px] text-muted-foreground">
                Elevação padrão de cards
              </p>
            </div>
            <div className="rounded-card p-4 shadow-overlay bg-surface border border-divider">
              <p className="text-sm font-medium">shadow-overlay</p>
              <p className="text-[13px] text-muted-foreground">
                Só para overlays (dialog, toast)
              </p>
            </div>
          </div>
        </Bloco>
      </div>
    </>
  );
}
