import { ShieldCheck } from "lucide-react";

import { CabecalhoPagina } from "@/components/app/page-header";
import { SalvarContaForm } from "@/components/conta/salvar-conta-form";
import { AlterarSenhaForm } from "@/components/conta/alterar-senha-form";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Aviso } from "@/components/ui/feedback";
import { PERFIL_DESCRICAO, PERFIL_ROTULO, MATRIZ_PERMISSOES } from "@/lib/permissions";
import { mascaraTelefone } from "@/lib/format";
import { exigirPermissao } from "@/lib/auth/server";

export const metadata = { title: "Configurações da conta" };

export default async function ConfiguracoesPage() {
  const sessao = await exigirPermissao("configuracoes.ver");

  const permissoes = Object.entries(MATRIZ_PERMISSOES)
    .filter(([, perfis]) => perfis.includes(sessao.perfil))
    .map(([acao]) => acao);

  return (
    <>
      <CabecalhoPagina
        titulo="Configurações da conta"
        descricao="Ajuste o que a clínica usa para falar com você e veja o que seu perfil pode fazer."
      />

      <SalvarContaForm
        nome={sessao.nome}
        email={sessao.email}
        telefone={sessao.telefone}
        avisosEmail={sessao.avisosEmail}
        avisosWhatsapp={sessao.avisosWhatsapp}
      />

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Segurança</CardTitle>
            <CardDescription>
              Para acessar a plataforma. A senha não pode ser reutilizada por
              outra pessoa.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <AlterarSenhaForm />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Seu acesso</CardTitle>
            <CardDescription>
              {PERFIL_DESCRICAO[sessao.perfil]}
            </CardDescription>
          </div>
          <Badge tom="destaque">{PERFIL_ROTULO[sessao.perfil]}</Badge>
        </CardHeader>
        <CardContent>
          <ul className="flex flex-col gap-2">
            <li className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">E-mail</span>
              <span className="font-medium">{sessao.email}</span>
            </li>
            <li className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Rede</span>
              <span className="font-medium">{sessao.redeNome}</span>
            </li>
            <li className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Unidade</span>
              <span className="font-medium">
                {sessao.unidadeNome ?? "Todas as unidades"}
              </span>
            </li>
            <li className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Ações liberadas</span>
              <span className="font-medium">{permissoes.length} de 20</span>
            </li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Sus dados e a LGPD</CardTitle>
            <CardDescription>
              Dados de pacientes ficam em nome da clínica. Aqui você só ajusta a sua
              conta.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 size-5 text-muted-foreground" />
          <div className="text-sm text-muted-foreground">
            <p>
              Nesta conta seu telefone aparece como{" "}
              <span className="font-medium text-foreground">
                {mascaraTelefone(sessao.telefone)}
              </span>
              . CPF, telefone e e-mail dos pacientes sempre vêm mascarados nas listas —
              só quem realmente precisa ligar pode revelar.
            </p>
            <p className="mt-3">
              Sessão expira sozinha depois de 8 horas, ao fim do turno.
            </p>
          </div>
        </CardContent>
      </Card>

      <Aviso tom="info">
        Quer trocar de perfil para testar? Use o menu do seu nome, no canto de baixo da
        barra lateral.
      </Aviso>
    </>
  );
}
