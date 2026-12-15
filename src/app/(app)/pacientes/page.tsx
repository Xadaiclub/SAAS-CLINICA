import Link from "next/link";
import { Search, Users } from "lucide-react";

import { NovoPacienteDialog } from "@/components/pacientes/novo-paciente-dialog";
import { CabecalhoPagina } from "@/components/app/page-header";
import { SeletorUnidade } from "@/components/app/seletor-unidade";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/form";
import { EstadoVazio } from "@/components/ui/feedback";
import { Tabela, TabelaRolavel, THead, TH, TD, TR } from "@/components/ui/table";
import { contarPacientes, buscarPacientes } from "@/lib/data/pacientes";
import { unidadesVisiveis } from "@/lib/data/escopo";
import { can } from "@/lib/permissions";
import {
  idade,
  mascaraCpf,
  mascaraTelefone,
} from "@/lib/format";
import { exigirPermissao } from "@/lib/auth/server";

export const metadata = { title: "Pacientes" };

export default async function PacientesPage({
  searchParams,
}: {
  searchParams: Promise<{ busca?: string; unidade?: string; pagina?: string }>;
}) {
  const sessao = await exigirPermissao("pacientes.ver");
  const { busca, unidade, pagina } = await searchParams;
  const termo = busca?.trim() ?? "";
  const paginaAtual = Math.max(1, Number(pagina) || 1);

  const [pacientes, opcoesUnidade] = await Promise.all([
    buscarPacientes(sessao, {
      busca: termo,
      unidadeParam: unidade,
      limite: 12,
      deslocamento: (paginaAtual - 1) * 12,
    }),
    unidadesVisiveis(sessao),
  ]);

  const total = await contarPacientes(sessao, unidade);
  const podeCadastrar = can(sessao, "pacientes.criar");
  const verConvenio = can(sessao, "pacientes.ver_historico");

  return (
    <>
      <CabecalhoPagina
        titulo="Pacientes"
        descricao={
          termo
            ? `Resultados para “${termo}”. CPF e telefone ficam mascarados por segurança.`
            : "Cadastros da sua unidade. Dados sensíveis aparecem mascarados nas listas."
        }
        acaoPrimaria={
          podeCadastrar ? (
            <NovoPacienteDialog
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
          <>
            <form
              className="flex w-full items-center gap-2 sm:w-[320px]"
              action="/pacientes"
            >
              {unidade ? (
                <input type="hidden" name="unidade" value={unidade} />
              ) : null}
              <div className="relative w-full">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  name="busca"
                  defaultValue={termo}
                  placeholder="Buscar por nome ou CPF"
                  aria-label="Buscar paciente"
                  className="pl-9"
                />
              </div>
              <Button type="submit" variant="secondary" size="md">
                Buscar
              </Button>
            </form>
            <SeletorUnidade
              unidades={opcoesUnidade}
              valor={unidade ?? opcoesUnidade[0]?.id ?? ""}
            />
          </>
        }
      />

      <Card>
        <CardContent className="px-0 pb-0">
          {pacientes.length === 0 ? (
            <EstadoVazio
              icone={Users}
              titulo={
                termo
                  ? "Não encontramos ninguém com esse nome"
                  : "Nenhum paciente cadastrado ainda"
              }
              descricao={
                termo
                  ? "Confira a escrita do nome ou busque pelo CPF. Se o paciente é novo, cadastre-o primeiro."
                  : "Assim que a primeira consulta for marcada, o cadastro aparece aqui."
              }
              acao={
                podeCadastrar ? (
                  <NovoPacienteDialog
                    variante="secondary"
                    rotulo="Cadastrar paciente"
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
                    <TH>Paciente</TH>
                    <TH>CPF</TH>
                    <TH>Telefone</TH>
                    <TH>Unidade</TH>
                    {verConvenio ? <TH>Convênio</TH> : null}
                    <TH className="text-right">Ações</TH>
                  </TR>
                </THead>
                <tbody>
                  {pacientes.map((p) => (
                    <TR key={p.id}>
                      <TD>
                        <Link
                          href={`/pacientes/${p.id}`}
                          className="font-medium hover:text-primary hover:underline"
                        >
                          {p.nome}
                        </Link>
                      </TD>
                      <TD className="text-muted-foreground">{mascaraCpf(p.cpf)}</TD>
                      <TD className="text-muted-foreground">
                        {mascaraTelefone(p.telefone)}
                      </TD>
                      <TD className="text-muted-foreground">{p.unidadeNome}</TD>
                      {verConvenio ? (
                        <TD>
                          <Badge tom="neutro">{p.convenio ?? "Particular"}</Badge>
                        </TD>
                      ) : null}
                      <TD className="text-right">
                        <Button asChild variant="ghost" size="sm">
                          <Link href={`/pacientes/${p.id}`}>Ver ficha</Link>
                        </Button>
                      </TD>
                    </TR>
                  ))}
                </tbody>
              </Tabela>
            </TabelaRolavel>
          )}
        </CardContent>
      </Card>

      <p className="text-[13px] text-muted-foreground">
        Mostrando {pacientes.length} de {total} pacientes · página {paginaAtual} ·{" "}
        <Link
          href={`/pacientes?pagina=${paginaAtual + 1}${unidade ? `&unidade=${unidade}` : ""}`}
          className="font-medium text-primary hover:underline"
        >
          próxima página
        </Link>
      </p>
    </>
  );
}
