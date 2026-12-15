import Link from "next/link";
import { MapPin, Phone } from "lucide-react";

import { CabecalhoPagina, Indicador } from "@/components/app/page-header";
import { NovaUnidadeDialog } from "@/components/unidades/nova-unidade-dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EstadoVazio } from "@/components/ui/feedback";
import { listarUnidades } from "@/lib/data/estrutura";
import { mascaraTelefone } from "@/lib/format";
import { exigirPermissao } from "@/lib/auth/server";

export const metadata = { title: "Unidades" };

const rotuloStatus: Record<string, string> = {
  ativa: "Ativa",
  implantacao: "Em implantação",
  inativa: "Inativa",
};

const tomStatus: Record<string, "sucesso" | "alerta" | "erro"> = {
  ativa: "sucesso",
  implantacao: "alerta",
  inativa: "erro",
};

export default async function UnidadesPage({
  searchParams,
}: {
  searchParams: Promise<{ novo?: string }>;
}) {
  const sessao = await exigirPermissao("unidades.ver");
  const { novo } = await searchParams;

  const unidades = await listarUnidades(sessao.redeId);

  const consultasHoje = unidades.reduce(
    (soma, unidade) => soma + Number(unidade.consultasHoje),
    0,
  );
  const pacientesTotal = unidades.reduce(
    (soma, unidade) => soma + Number(unidade.pacientes),
    0,
  );

  return (
    <>
      <CabecalhoPagina
        titulo="Unidades"
        descricao="Cada unidade tem agenda, equipe e recepção próprias. Tudo na mesma rede."
        acaoPrimaria={
          <NovaUnidadeDialog abrirAutomaticamente={novo === "1"} />
        }
      />

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Rede hoje</CardTitle>
            <CardDescription>
              {unidades.length} unidades · {sessao.redeNome}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 sm:grid-cols-3">
            <Indicador
              rotulo="Consultas hoje"
              valor={String(consultasHoje)}
              observacao="todas as unidades"
            />
            <Indicador
              rotulo="Pacientes no cadastro"
              valor={String(pacientesTotal)}
              observacao="base da rede"
            />
            <Indicador
              rotulo="Equipe ativa"
              valor={String(
                unidades.reduce((soma, u) => soma + Number(u.profissionais), 0),
              )}
              observacao="profissionais atendendo"
            />
          </div>
        </CardContent>
      </Card>

      {unidades.length === 0 ? (
        <Card>
          <EstadoVazio
            titulo="Nenhuma unidade cadastrada"
            descricao="Cadastre a primeira unidade para começar a montar as agendas da rede."
          />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {unidades.map((unidade) => (
            <Card key={unidade.id}>
              <CardHeader>
                <div className="min-w-0 flex-1">
                  <CardTitle className="truncate">{unidade.nome}</CardTitle>
                  <CardDescription className="truncate">
                    {unidade.endereco} · {unidade.cidade}/{unidade.uf}
                  </CardDescription>
                </div>
                <Badge tom={tomStatus[unidade.status] ?? "neutro"}>
                  {rotuloStatus[unidade.status] ?? unidade.status}
                </Badge>
              </CardHeader>
              <CardContent>
                <ul className="flex flex-col gap-3 text-sm">
                  <li className="flex items-center gap-2 text-muted-foreground">
                    <MapPin className="size-4 shrink-0" />
                    {unidade.cidade}/{unidade.uf}
                  </li>
                  <li className="flex items-center gap-2 text-muted-foreground">
                    <Phone className="size-4 shrink-0" />
                    {mascaraTelefone(unidade.telefone)}
                  </li>
                </ul>

                <div className="mt-6 grid grid-cols-3 gap-4">
                  <Indicador
                    rotulo="Consultas hoje"
                    valor={String(unidade.consultasHoje)}
                  />
                  <Indicador rotulo="Pacientes" valor={String(unidade.pacientes)} />
                  <Indicador
                    rotulo="Profissionais"
                    valor={String(unidade.profissionais)}
                  />
                </div>
              </CardContent>
              <CardFooter className="pt-0">
                <Button asChild variant="secondary" size="md">
                  <Link href={`/agenda?unidade=${unidade.id}`}>Ver agenda</Link>
                </Button>
                <Button asChild variant="ghost" size="md">
                  <Link href={`/usuarios?unidade=${unidade.id}`}>Ver equipe de acesso</Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
