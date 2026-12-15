import type { Metadata } from "next";

import { Aviso } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { PROJETO, inicialMarca } from "@/lib/projeto";

export const metadata: Metadata = {
  title: "Criar conta da clínica",
};

export default async function CriarContaPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  const { erro } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-12">
      <div className="w-full max-w-[440px]">
        <div className="mb-6 flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex size-8 items-center justify-center rounded-[10px] bg-primary text-[13px] font-bold text-white"
          >
            {inicialMarca}
          </span>
          <span className="text-sm font-semibold">{PROJETO.nome}</span>
        </div>

        <h1 className="text-2xl font-semibold tracking-[-0.02em]">
          Criar conta da clínica
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Crie a rede da sua clínica e a sua conta de administrador. Depois
          convide a equipe — cada pessoa entra com o próprio acesso.
        </p>

        <div className="mt-8 flex flex-col gap-4">
          {erro ? (
            <Aviso tom="erro" titulo="Não foi possível criar a conta">
              {erro}
            </Aviso>
          ) : null}

          <form
            action="/api/auth/criar-conta"
            method="POST"
            className="flex flex-col gap-4"
          >
            <Field
              label="Nome da clínica"
              htmlFor="nomeClinica"
              ajuda="Aparece no menu e nos cabeçalhos da sua equipe."
            >
              <Input
                id="nomeClinica"
                name="nomeClinica"
                required
                placeholder="Ex.: Clínica Vida Nova"
              />
            </Field>
            <Field
              label="Endereço da unidade principal"
              htmlFor="endereco"
              ajuda="A primeira unidade é criada junto com a conta — você cadastra as outras depois."
            >
              <Input
                id="endereco"
                name="endereco"
                required
                placeholder="Ex.: Rua das Flores, 120 — Centro"
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-[1fr_100px]">
              <Field label="Cidade" htmlFor="cidade">
                <Input id="cidade" name="cidade" required placeholder="Ex.: São Paulo" />
              </Field>
              <Field label="UF" htmlFor="uf">
                <Input
                  id="uf"
                  name="uf"
                  required
                  maxLength={2}
                  placeholder="SP"
                />
              </Field>
            </div>
            <Field
              label="Slug"
              htmlFor="slug"
              ajuda="Identificador interno — minúsculas, números e hífens."
            >
              <Input id="slug" name="slug" required placeholder="Ex.: vida-nova" />
            </Field>
            <Field label="Seu nome" htmlFor="adminNome">
              <Input
                id="adminNome"
                name="adminNome"
                required
                placeholder="Ex.: Admin Vida Nova"
              />
            </Field>
            <Field label="Seu e-mail de acesso" htmlFor="adminEmail">
              <Input
                id="adminEmail"
                name="adminEmail"
                type="email"
                autoComplete="email"
                required
                placeholder="voce@suaclinica.com.br"
              />
            </Field>
            <Field
              label="Sua senha"
              htmlFor="senha"
              ajuda="Mínimo de 8 caracteres."
            >
              <Input
                id="senha"
                name="senha"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={72}
                required
              />
            </Field>
            <Field label="Confirmar a senha" htmlFor="confirmarSenha">
              <Input
                id="confirmarSenha"
                name="confirmarSenha"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
              />
            </Field>

            <Button type="submit" variant="primary" size="lg" block>
              Criar conta da clínica
            </Button>
          </form>

          <p className="text-[13px] text-muted-foreground">
            Já tem acesso?{" "}
            <a href="/login" className="text-foreground hover:underline">
              Entrar
            </a>
          </p>
        </div>
      </div>
    </main>
  );
}
