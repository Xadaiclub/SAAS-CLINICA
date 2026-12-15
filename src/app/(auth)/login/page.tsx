import type { Metadata } from "next";

import { LoginForm } from "@/components/auth/login-form";
import { emModoDemo } from "@/lib/auth/demo";
import { PROJETO, inicialMarca } from "@/lib/projeto";

export const metadata: Metadata = {
  title: "Entrar",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ proxima?: string; erro?: string; email?: string }>;
}) {
  const { proxima, erro, email } = await searchParams;
  const destino = proxima?.startsWith("/") && !proxima.startsWith("//")
    ? proxima
    : "/inicio";
  const senhaFixa = Boolean(process.env.SENHA_DEMO_HASH);
  const modoDemo = emModoDemo();

  return (
    <main className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Lado institucional: acolhe, não vende. */}
      <section className="relative hidden flex-col justify-between bg-sidebar p-12 lg:flex">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex size-8 items-center justify-center rounded-[10px] bg-primary text-[13px] font-bold text-white"
          >
            {inicialMarca}
          </span>
          <span className="text-sm font-semibold text-white">{PROJETO.nome}</span>
        </div>

        <div className="max-w-[44ch]">
          <p className="text-2xl leading-snug font-semibold tracking-[-0.02em] text-white">
            {PROJETO.tagline}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-sidebar-foreground">
            {PROJETO.descricao}
          </p>
        </div>

        <ul className="flex flex-col gap-3 text-sm text-sidebar-foreground">
          {PROJETO.diferenciais.map((frase) => (
            <li key={frase} className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="size-1.5 shrink-0 rounded-full bg-primary"
              />
              {frase}
            </li>
          ))}
        </ul>
      </section>

      <section className="flex items-center justify-center px-6 py-12 sm:px-10">
        <div className="w-full max-w-[420px]">
          <div className="lg:hidden">
            <span
              aria-hidden="true"
              className="mb-5 flex size-9 items-center justify-center rounded-[10px] bg-primary text-sm font-bold text-white"
            >
              {inicialMarca}
            </span>
          </div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em]">
            Entrar na sua conta
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Use o e-mail que a clínica cadastrou para você.
          </p>

          <div className="mt-8">
            <LoginForm
              proxima={destino}
              senhaFixa={senhaFixa}
              erro={erro}
              emailInformado={email}
              modoDemo={modoDemo}
            />
          </div>

          <p className="mt-8 text-[13px] text-muted-foreground">
            Esqueceu a senha? Fale com o gestor da sua unidade que ele envia um
            novo acesso.{" "}
            <a
              href="/criar-conta"
              className="font-medium text-foreground hover:underline"
            >
              Sua clínica é nova? Criar conta.
            </a>
          </p>
        </div>
      </section>
    </main>
  );
}
