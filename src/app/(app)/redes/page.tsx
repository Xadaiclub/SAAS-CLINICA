import { CabecalhoPagina } from "@/components/app/page-header";
import { NovaRedeDialog } from "@/components/redes/nova-rede-dialog";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EstadoVazio } from "@/components/ui/feedback";
import { ehDonoDoSaas } from "@/lib/auth/dono";
import { exigirPermissao } from "@/lib/auth/server";
import { listarRedes } from "@/lib/data/redes";
import { dataCurta } from "@/lib/format";
import { redirect } from "next/navigation";

export const metadata = { title: "Clínicas · back-office" };

/**
 * Back-office do dono do SaaS: provisionamento e visão de todas as clínicas.
 * Barreiras: middleware (redes.provisionar) + exigirPermissao + ehDonoDoSaas.
 */
export default async function RedesPage() {
  const sessao = await exigirPermissao("redes.provisionar");
  if (!ehDonoDoSaas(sessao.email)) redirect("/sem-acesso");

  const redes = await listarRedes();

  return (
    <>
      <CabecalhoPagina
        titulo="Clínicas"
        descricao="Back-office do SaaS: cada clínica é uma rede isolada — o admin dela cadastra unidades, funcionários e pacientes sem enxergar as outras."
        acaoPrimaria={<NovaRedeDialog />}
      />

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Todas as clínicas</CardTitle>
            <CardDescription>
              {redes.length === 0
                ? "Nenhuma clínica provisionada ainda."
                : `${redes.length} clínica(s) na plataforma.`}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          {redes.length === 0 ? (
            <EstadoVazio
              titulo="Nenhuma clínica"
              descricao="Use 'Nova clínica' para provisionar a primeira rede e o admin dela."
            />
          ) : (
            <ul className="flex flex-col">
              {redes.map((rede) => (
                <li
                  key={rede.id}
                  className="flex flex-col gap-1 border-b border-divider px-6 py-4 sm:flex-row sm:items-center sm:gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{rede.nome}</p>
                    <p className="text-[13px] text-muted-foreground">
                      {rede.slug} · desde {dataCurta(rede.criadoEm)}
                    </p>
                  </div>
                  <Badge tom="neutro" className="shrink-0 self-start sm:self-auto">
                    {rede.unidades} unidade(s)
                  </Badge>
                  <Badge tom="info" className="shrink-0 self-start sm:self-auto">
                    {rede.usuarios} usuário(s)
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </>
  );
}
