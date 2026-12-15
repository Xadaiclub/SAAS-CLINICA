import type { Metadata } from "next";
import Link from "next/link";

import { DefinirSenhaForm } from "@/components/auth/definir-senha-form";
import { PROJETO, inicialMarca } from "@/lib/projeto";

export const metadata: Metadata = {
  title: "Definir senha",
};

export default async function DefinirSenhaPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-12">
      <div className="w-full max-w-[420px]">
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
          Definir sua senha
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Escolha uma senha para o seu acesso — mínimo de 8 caracteres.
        </p>

        <div className="mt-8">
          <DefinirSenhaForm token={token ?? ""} />
        </div>

        <p className="mt-8 text-[13px] text-muted-foreground">
          Já defineu a senha?{" "}
          <Link href="/login" className="text-foreground hover:underline">
            Ir para o login
          </Link>
        </p>
      </div>
    </main>
  );
}
