import { CabecalhoPagina } from "@/components/app/page-header";
import { Bloco } from "@/components/design-system/bloco";
import { SecaoBotoes } from "@/components/design-system/secao-botoes";
import { SecaoCardsFeedback } from "@/components/design-system/secao-cards-feedback";
import { SecaoFormularios } from "@/components/design-system/secao-formularios";
import { SecaoPadroes } from "@/components/design-system/secao-padroes";
import { SecaoTipografia } from "@/components/design-system/secao-tipografia";
import { SecaoTokens } from "@/components/design-system/secao-tokens";
import { Aviso } from "@/components/ui/feedback";
import { exigirPermissao } from "@/lib/auth/server";

export const metadata = { title: "Design system" };

const SUMARIO = [
  { id: "regras", rotulo: "Regras de uso" },
  { id: "cores", rotulo: "Cores e tokens" },
  { id: "tipografia", rotulo: "Tipografia" },
  { id: "botoes", rotulo: "Botões e badges" },
  { id: "formularios", rotulo: "Formulários e overlays" },
  { id: "cards-feedback", rotulo: "Cards e feedback" },
  { id: "padroes", rotulo: "Padrões de página" },
];

export default async function DesignSystemPage() {
  await exigirPermissao("designsystem.ver");

  return (
    <>
      <CabecalhoPagina
        titulo="Design system"
        descricao="Referência viva do visual do projeto. Antes de construir qualquer tela, comece por aqui — componente novo entra nesta referência antes de ser usado."
      />

      <nav className="flex flex-wrap gap-2">
        {SUMARIO.map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            className="rounded-control bg-surface px-3 py-1.5 text-[13px] font-medium shadow-card hover:bg-muted"
          >
            {item.rotulo}
          </a>
        ))}
      </nav>

      <Aviso tom="info" titulo="Regra viva">
        Toda UI nova deve usar o que está nesta referência. Quando algo não
        existir: implemente em <code>src/components/ui/*</code> ou{" "}
        <code>globals.css</code>, adicione o exemplo aqui, e só então use.
        Componente usado fora da referência é falha de processo.
      </Aviso>

      <SecaoPadroes />
      <SecaoTokens />
      <SecaoTipografia />
      <SecaoBotoes />
      <SecaoFormularios />
      <SecaoCardsFeedback />

      <Bloco
        id="regras"
        nivel={2}
        titulo="Regras de uso"
        descricao="As regras não negociáveis do visual — elas valem para qualquer tela do projeto."
      >
        <ul className="list-disc pl-5 text-sm">
          <li>
            Verde <code>primary</code> é a ÚNICA ação primária da tela — todo o
            resto é secundário/ghost.
          </li>
          <li>
            Dados de pacientes: sempre mascarados nas listas (LGPD); revelação
            é interação explícita.
          </li>
          <li>
            Estados vazios dizem o que fazer a seguir; erros dizem o próximo
            passo.
          </li>
          <li>
            Nenhuma consulta sem escopo (<code>rede_id</code> +
            unidade/profissional).
          </li>
          <li>
            Datas em pt-BR no fuso de São Paulo (<code>format.ts</code>); nunca{" "}
            <code>Date.now()</code> no render de client component.
          </li>
          <li>Ícones só de lucide-react — nunca emoji como ícone.</li>
        </ul>
      </Bloco>
    </>
  );
}
