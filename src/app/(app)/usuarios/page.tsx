import { UserPlus, UsersRound } from "lucide-react";

import { NovoUsuarioDialog } from "@/components/usuarios/novo-usuario-dialog";
import { GerarLinkAcesso } from "@/components/usuarios/gerar-link-acesso";
import { CabecalhoPagina } from "@/components/app/page-header";
import { SeletorUnidade } from "@/components/app/seletor-unidade";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EstadoVazio } from "@/components/ui/feedback";
import { Tabela, TabelaRolavel, THead, TH, TD, TR } from "@/components/ui/table";
import { buscarUsuarios } from "@/lib/data/equipe";
import { unidadesVisiveis } from "@/lib/data/escopo";
import { can, PERFIL_ROTULO } from "@/lib/permissions";
import {
  dataCurta,
  horaCurta,
  iniciaisNome,
  mascaraTelefone,
} from "@/lib/format";
import { exigirPermissao } from "@/lib/auth/server";

export const metadata = { title: "Usuários e perfis" };

const tomStatus = {
  ativo: "sucesso",
  convite_pendente: "alerta",
  inativo: "erro",
} as const;

const rotuloStatus = {
  ativo: "Ativo",
  convite_pendente: "Convite enviado",
  inativo: "Inativo",
} as const;

export default async function UsuariosPage({
  searchParams,
}: {
  searchParams: Promise<{ unidade?: string }>;
}) {
  const sessao = await exigirPermissao("usuarios.ver");
  const { unidade } = await searchParams;

  const [usuarios, opcoesUnidade] = await Promise.all([
    buscarUsuarios(sessao, unidade),
    unidadesVisiveis(sessao),
  ]);

  const podeCriar = can(sessao, "usuarios.criar");

  return (
    <>
      <CabecalhoPagina
        titulo="Usuários e perfis"
        descricao="Cada pessoa entra com o papel certo: recepção, equipe clínica, gestor ou administrador da rede."
        acaoPrimaria={
          podeCriar ? (
            <NovoUsuarioDialog
              unidades={opcoesUnidade}
              unidadeFixa={
                sessao.perfil === "admin_rede"
                  ? (opcoesUnidade.length === 1
                      ? (opcoesUnidade[0]?.id ?? null)
                      : (unidade ?? null))
                  : sessao.unidadeId
              }
              podeCriarAdminRede={sessao.perfil === "admin_rede"}
            />
          ) : null
        }
        acoesSecundarias={
          <>
            <SeletorUnidade
              unidades={opcoesUnidade}
              valor={unidade ?? opcoesUnidade[0]?.id ?? ""}
            />
            <Badge tom="neutro">{usuarios.length} pessoas</Badge>
          </>
        }
      />

      <Card>
        <CardContent className="px-0 pb-0">
          {usuarios.length === 0 ? (
            <EstadoVazio
              icone={UsersRound}
              titulo="Nenhum acesso criado ainda"
              descricao="Convide a recepção primeiro: é quem mais usa o sistema, de manhã cedo."
              acao={
                podeCriar ? (
                  <NovoUsuarioDialog
                    variante="secondary"
                    rotulo="Convidar usuário"
                    unidades={opcoesUnidade}
                    unidadeFixa={sessao.unidadeId ?? opcoesUnidade[0]?.id ?? null}
                    podeCriarAdminRede={sessao.perfil === "admin_rede"}
                  />
                ) : null
              }
            />
          ) : (
            <TabelaRolavel>
              <Tabela>
                <THead>
                  <TR className="hover:bg-transparent">
                    <TH>Pessoa</TH>
                    <TH>Perfil</TH>
                    <TH>Unidade</TH>
                    <TH>Telefone</TH>
                    <TH>Último acesso</TH>
                    <TH className="text-right">Status</TH>
                  </TR>
                </THead>
                <tbody>
                  {usuarios.map((u) => (
                    <TR key={u.id}>
                      <TD>
                        <div className="flex items-center gap-3">
                          <span className="flex size-9 items-center justify-center rounded-full bg-muted text-[12px] font-semibold text-muted-foreground">
                            {iniciaisNome(u.nome)}
                          </span>
                          <span>
                            <span className="block font-medium">{u.nome}</span>
                            <span className="block text-[12px] text-muted-foreground">
                              {u.email}
                            </span>
                          </span>
                        </div>
                      </TD>
                      <TD>
                        <Badge tom={u.perfil === "admin_rede" ? "destaque" : "neutro"}>
                          {PERFIL_ROTULO[u.perfil]}
                        </Badge>
                      </TD>
                      <TD className="text-muted-foreground">
                        {u.unidadeNome ?? "Rede inteira"}
                      </TD>
                      <TD className="text-muted-foreground">
                        {mascaraTelefone(u.telefone)}
                      </TD>
                      <TD className="text-muted-foreground">
                        {u.ultimoAcesso
                          ? `${dataCurta(u.ultimoAcesso)} às ${horaCurta(u.ultimoAcesso)}`
                          : "Nunca acessou"}
                      </TD>
                      <TD className="text-right">
                        <Badge tom={tomStatus[u.status]}>
                          {rotuloStatus[u.status]}
                        </Badge>
                      </TD>
                      <TD className="text-right">
                        {podeCriar ? (
                          <GerarLinkAcesso usuarioId={u.id} nome={u.nome} />
                        ) : null}
                      </TD>
                    </TR>
                  ))}
                </tbody>
              </Tabela>
            </TabelaRolavel>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex items-start gap-3 py-6">
          <UserPlus className="mt-0.5 size-5 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            Perfis: o administrador da rede cria unidades e acessos; o gestor da
            unidade convida a equipe local; recepção agenda e confirma; profissional
            vê a própria agenda. O menu já se ajusta sozinho para cada perfil.
          </p>
        </CardContent>
      </Card>
    </>
  );
}
