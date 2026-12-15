import { Search } from "lucide-react";

import { CabecalhoPagina } from "@/components/app/page-header";
import { SeletorUnidade } from "@/components/app/seletor-unidade";
import { NovoProfissionalDialog } from "@/components/profissionais/novo-profissional-dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/form";
import { EstadoVazio } from "@/components/ui/feedback";
import { Tabela, TabelaRolavel, THead, TH, TD, TR } from "@/components/ui/table";
import { buscarProfissionais } from "@/lib/data/equipe";
import { unidadesVisiveis } from "@/lib/data/escopo";
import { can } from "@/lib/permissions";
import { iniciaisNome } from "@/lib/format";
import { exigirPermissao } from "@/lib/auth/server";

export const metadata = { title: "Profissionais" };

export default async function ProfissionaisPage({
  searchParams,
}: {
  searchParams: Promise<{ unidade?: string }>;
}) {
  const sessao = await exigirPermissao("profissionais.ver");
  const { unidade } = await searchParams;

  const [profissionais, opcoesUnidade] = await Promise.all([
    buscarProfissionais(sessao, unidade),
    unidadesVisiveis(sessao),
  ]);

  const podeCadastrar = can(sessao, "profissionais.criar");

  return (
    <>
      <CabecalhoPagina
        titulo="Profissionais"
        descricao="Equipe clínica da unidade, com a agenda de hoje de cada um."
        acaoPrimaria={
          podeCadastrar ? (
            <NovoProfissionalDialog
              unidades={opcoesUnidade}
              unidadeFixa={
                sessao.perfil === "admin_rede"
                  ? (unidade ?? opcoesUnidade[0]?.id ?? null)
                  : sessao.unidadeId
              }
            />
          ) : null
        }
        acoesSecundarias={
          <SeletorUnidade
            unidades={opcoesUnidade}
            valor={unidade ?? opcoesUnidade[0]?.id ?? ""}
          />
        }
      />

      <Card>
        <CardContent className="px-0 pb-0">
          {profissionais.length === 0 ? (
            <EstadoVazio
              icone={Search}
              titulo="Nenhum profissional cadastrado"
              descricao="Cadastre a equipe para começar a encaixar consultas na agenda."
              acao={
                podeCadastrar ? (
                  <NovoProfissionalDialog
                    variante="secondary"
                    rotulo="Cadastrar profissional"
                    unidades={opcoesUnidade}
                    unidadeFixa={sessao.unidadeId ?? opcoesUnidade[0]?.id ?? null}
                  />
                ) : null
              }
            />
          ) : (
            <TabelaRolavel>
              <Tabela>
                <THead>
                  <TR className="hover:bg-transparent">
                    <TH>Profissional</TH>
                    <TH>Especialidade</TH>
                    <TH>Registro</TH>
                    <TH>Unidade</TH>
                    <TH className="text-right">Consultas hoje</TH>
                  </TR>
                </THead>
                <tbody>
                  {profissionais.map((p) => (
                    <TR key={p.id}>
                      <TD>
                        <div className="flex items-center gap-3">
                          <span className="flex size-9 items-center justify-center rounded-full bg-primary-soft text-[12px] font-semibold text-primary-soft-foreground">
                            {iniciaisNome(p.nome)}
                          </span>
                          <span>
                            <span className="block font-medium">{p.nome}</span>
                            <span className="block text-[12px] text-muted-foreground">
                              {p.ativo ? "Em atendimento" : "Afastado"}
                            </span>
                          </span>
                        </div>
                      </TD>
                      <TD className="text-muted-foreground">{p.especialidade}</TD>
                      <TD className="text-muted-foreground">
                        {p.conselhoRegistro ?? "—"}
                      </TD>
                      <TD className="text-muted-foreground">{p.unidadeNome}</TD>
                      <TD className="text-right">
                        <Badge tom={Number(p.consultasHoje) > 0 ? "destaque" : "neutro"}>
                          {p.consultasHoje}
                        </Badge>
                      </TD>
                    </TR>
                  ))}
                </tbody>
              </Tabela>
            </TabelaRolavel>
          )}
        </CardContent>
      </Card>
    </>
  );
}
