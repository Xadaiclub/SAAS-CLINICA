import type { ReactNode } from "react";

import { Sidebar } from "@/components/app/sidebar";
import { db } from "@/db";
import { usuariosPerfis } from "@/db/schema";
import { inArray } from "drizzle-orm";
import { USUARIOS_DEMO } from "@/lib/auth/demo";
import { exigirSessao } from "@/lib/auth/server";

export default async function LayoutAplicado({
  children,
}: {
  children: ReactNode;
}) {
  const sessao = await exigirSessao();

  const demos = await db
    .select({
      nome: usuariosPerfis.nome,
      email: usuariosPerfis.email,
      perfil: usuariosPerfis.perfil,
    })
    .from(usuariosPerfis)
    .where(inArray(usuariosPerfis.email, [...USUARIOS_DEMO]));

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[272px_1fr]">
      <Sidebar
        sessao={{
          nome: sessao.nome,
          email: sessao.email,
          perfil: sessao.perfil,
          redeNome: sessao.redeNome,
          unidadeNome: sessao.unidadeNome,
        }}
        usuariosDemo={demos}
      />
      <main className="min-w-0 px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
        <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-8">
          {children}
        </div>
      </main>
    </div>
  );
}
