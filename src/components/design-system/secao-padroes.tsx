import Link from "next/link";
import { DoorOpen } from "lucide-react";

import { CabecalhoPagina } from "@/components/app/page-header";
import { Bloco } from "@/components/design-system/bloco";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { dataCompleta, dataCurta, horaCurta, mascaraCpf, mascaraEmail, mascaraTelefone } from "@/lib/format";

/** Padrões de página: o que se repete em toda tela além dos componentes. */
export function SecaoPadroes() {
  return (
    <>
      <h2 className="text-base font-semibold">Padrões de página</h2>
      <p className="mt-1 max-w-[70ch] text-sm text-muted-foreground">
        Os arranjos que se repetem de tela em tela — o que resolve antes de
        inventar layout novo.
      </p>
      <div className="mt-4 flex flex-col gap-6">
        <Bloco
          id="cabecalho"
          titulo="CabecalhoPagina"
          descricao="Toda tela começa por ele: h1 + descrição + UMA ação primária + secundárias. Nunca dois primary na mesma tela."
        >
          <div className="rounded-card border border-divider bg-background p-4">
            <CabecalhoPagina
              titulo="Exemplo de página"
              descricao="Descrição de uma linha com o contexto — unidade, perfil, período."
              acaoPrimaria={
                <Button variant="primary" size="md">
                  <DoorOpen />
                  Ação primária
                </Button>
              }
              acoesSecundarias={
                <Button asChild variant="ghost" size="md">
                  <Link href="#cabecalho">Voltar</Link>
                </Button>
              }
            />
          </div>
        </Bloco>

        <Bloco
          id="padrao-listas"
          titulo="Listas"
          descricao="Row padrão: borda inferior, quebra para coluna no mobile, badge com shrink-0. O dado mais importante (data) nunca some."
        >
          <ul className="overflow-hidden rounded-card border border-divider">
            <li className="flex flex-col gap-1 border-b border-divider px-6 py-4 sm:flex-row sm:items-center sm:gap-4">
              <p className="text-sm font-medium sm:w-32 sm:shrink-0">
                28/11 · 08:00
              </p>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm">Dra. Ana Lima</p>
                <p className="text-[13px] text-muted-foreground">Clínico geral</p>
              </div>
              <Badge className="shrink-0 self-start sm:self-auto" tom="sucesso">
                Confirmado
              </Badge>
            </li>
            <li className="flex flex-col gap-1 px-6 py-4 sm:flex-row sm:items-center sm:gap-4">
              <p className="text-sm font-medium sm:w-32 sm:shrink-0">27/11</p>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm">Dr. Rafael Moraes</p>
                <p className="text-[13px] text-muted-foreground">Clínico geral</p>
              </div>
              <Badge className="shrink-0 self-start sm:self-auto" tom="alerta">
                Faltou
              </Badge>
            </li>
          </ul>
        </Bloco>

        <Bloco
          id="padrao-mascaras"
          titulo="Máscaras LGPD"
          descricao="Formato único via format.ts. Revelar contato completo é interação explícita (RevelarContato), não texto solto."
        >
          <dl className="grid gap-4 sm:grid-cols-3">
            <div>
              <dt className="text-[12px] tracking-[0.04em] text-muted-foreground uppercase">CPF</dt>
              <dd className="mt-0.5 text-sm font-medium">{mascaraCpf("54468027011")}</dd>
            </div>
            <div>
              <dt className="text-[12px] tracking-[0.04em] text-muted-foreground uppercase">Telefone</dt>
              <dd className="mt-0.5 text-sm font-medium">{mascaraTelefone("11987654321")}</dd>
            </div>
            <div>
              <dt className="text-[12px] tracking-[0.04em] text-muted-foreground uppercase">E-mail</dt>
              <dd className="mt-0.5 text-sm font-medium">{mascaraEmail("marina@exemplo.com.br")}</dd>
            </div>
          </dl>
        </Bloco>

        <Bloco
          id="padrao-datas"
          titulo="Datas"
          descricao="Fonte única: format.ts, fuso America/Sao_Paulo com offset -03:00. Nunca Intl direto na tela."
        >
          <div className="flex flex-wrap gap-8 text-sm">
            <span>
              dataCurta → <strong>{dataCurta("2026-11-28T11:00:00Z")}</strong>
            </span>
            <span>
              dataCompleta → <strong>{dataCompleta("1978-04-12T12:00:00Z")}</strong>
            </span>
            <span>
              horaCurta → <strong>{horaCurta("2026-11-28T11:00:00Z")}</strong>
            </span>
          </div>
        </Bloco>

        <Bloco
          id="padrao-shell"
          titulo="Shell de navegação"
          descricao="Sidebar em grafite fixa no desktop (item ativo em primary, hover sutil) e header mobile com hamburger. Perfil decide os itens via matriz de permissões — nada de menu escondendo ação proibida."
        >
          <p className="text-sm text-muted-foreground">
            Implementação: <code>src/components/app/sidebar.tsx</code> e{" "}
            <code>(app)/layout.tsx</code>. Novas rotas precisam de entrada em{" "}
            <code>ROTAS_PROTEGIDAS</code> + item no menu (se aplicável) + guarda
            na página + guard na action.
          </p>
        </Bloco>
      </div>
    </>
  );
}
