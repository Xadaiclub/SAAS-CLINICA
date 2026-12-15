"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarPlus, ChevronDown, LogOut, Menu, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dropdown,
  DropdownConteudo,
  DropdownItem,
  DropdownRotulo,
  DropdownSeparador,
  DropdownTrigger,
} from "@/components/ui/dropdown-menu";
import { ITENS_MENU } from "@/lib/nav";
import { can, PERFIL_ROTULO, type Acao, type Perfil } from "@/lib/permissions";
import { iniciaisNome } from "@/lib/format";
import { PROJETO, inicialMarca } from "@/lib/projeto";
import { cn } from "@/lib/utils";

type SessaoSidebar = {
  nome: string;
  email: string;
  perfil: Perfil;
  redeNome: string;
  unidadeNome: string | null;
};

type SessaoDemo = { nome: string; email: string; perfil: Perfil };

const ROTULOS_CURTOS: Record<Perfil, string> = {
  admin_rede: "Rede",
  gestor_unidade: "Gestor",
  medico: "Profissional",
  recepcao: "Recepção",
};

export function Sidebar({
  sessao,
  usuariosDemo,
}: {
  sessao: SessaoSidebar;
  usuariosDemo: SessaoDemo[];
}) {
  const pathname = usePathname();
  const [aberto, setAberto] = useState(false);

  useEffect(() => {
    // Fechar o menu mobile ao trocar de rota — intencional (estado de UI
    // derivado da navegação; refez-lo via onClick duplicaria o handler em
    // cada Link do menu).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAberto(false);
  }, [pathname]);

  const itens = ITENS_MENU.filter((item) =>
    can({ perfil: sessao.perfil }, item.acao as Acao),
  );

  return (
    <>
      {/* Barra superior no mobile */}
      <div className="flex items-center justify-between bg-sidebar px-4 py-3 lg:hidden">
        <Marca rede={sessao.redeNome} />
        <button
          type="button"
          onClick={() => setAberto((v) => !v)}
          aria-expanded={aberto}
          aria-label={aberto ? "Fechar menu" : "Abrir menu"}
          className="flex size-11 items-center justify-center rounded-control text-sidebar-foreground hover:bg-sidebar-hover"
        >
          {aberto ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {aberto ? (
        <div
          className="fixed inset-0 z-40 bg-[#1f2a2e]/40 lg:hidden"
          onClick={() => setAberto(false)}
        />
      ) : null}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col bg-sidebar transition-transform lg:sticky lg:inset-y-auto lg:top-0 lg:h-screen lg:translate-x-0",
          aberto ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="hidden px-6 pt-7 pb-5 lg:block">
          <Marca rede={sessao.redeNome} />
        </div>

        <nav className="flex-1 px-3 py-4 lg:pt-0">
          {sessao.unidadeNome ? (
            <p className="px-3 pb-3 text-[12px] tracking-[0.05em] text-sidebar-muted uppercase">
              {sessao.unidadeNome}
            </p>
          ) : null}
          <ul className="flex flex-col gap-1">
            {itens.map((item) => {
              const ativo =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icone = item.icone;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={ativo ? "page" : undefined}
                    className={cn(
                      "flex min-h-11 items-center gap-3 rounded-control px-3 text-sm transition-colors",
                      ativo
                        ? "bg-primary font-medium text-white"
                        : "text-sidebar-foreground hover:bg-sidebar-hover",
                    )}
                  >
                    <Icone
                      className={cn("size-4 shrink-0", ativo ? "text-white" : "text-sidebar-muted")}
                    />
                    {item.rotulo}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Ação rápida sempre à mão: a recepção agenda por telefone. */}
        {can({ perfil: sessao.perfil }, "agenda.criar") ? (
          <div className="px-3 pb-3">
            <Button asChild variant="primary" size="lg" block>
              <Link href="/agenda?novo=1">
                <CalendarPlus />
                Agendar consulta
              </Link>
            </Button>
          </div>
        ) : null}

        <div className="px-3 pb-5">
          <Dropdown>
            <DropdownTrigger asChild>
              <button
                type="button"
                className="flex min-h-14 w-full items-center gap-3 rounded-control px-3 text-left hover:bg-sidebar-hover"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-[12px] font-semibold text-white">
                  {iniciaisNome(sessao.nome)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-white">
                    {sessao.nome}
                  </span>
                  <span className="block truncate text-[12px] text-sidebar-muted">
                    {PERFIL_ROTULO[sessao.perfil]}
                  </span>
                </span>
                <ChevronDown className="size-4 shrink-0 text-sidebar-muted" />
              </button>
            </DropdownTrigger>
            <DropdownConteudo>
              <DropdownRotulo>Conta</DropdownRotulo>
              <DropdownItem asChild>
                <Link href="/configuracoes">Configurações da conta</Link>
              </DropdownItem>
              {usuariosDemo.length > 0 ? (
                <>
                  <DropdownSeparador />
                  <DropdownRotulo>Ver como (dados de exemplo)</DropdownRotulo>
                  {usuariosDemo.map((demo) => (
                    <form action="/api/auth/como" method="POST" key={demo.email}>
                      <input type="hidden" name="email" value={demo.email} />
                      <button
                        type="submit"
                        className="flex min-h-11 w-full items-center justify-between rounded-control px-3 text-left text-sm hover:bg-muted"
                      >
                        <span>{demo.nome}</span>
                        <span className="text-[12px] text-muted-foreground">
                          {ROTULOS_CURTOS[demo.perfil]}
                        </span>
                      </button>
                    </form>
                  ))}
                </>
              ) : null}
              <DropdownSeparador />
              <form action="/api/auth/sair" method="POST">
                <button
                  type="submit"
                  className="flex min-h-11 w-full items-center gap-2 rounded-control px-3 text-sm text-destructive hover:bg-destructive-soft"
                >
                  <LogOut className="size-4" />
                  Sair da conta
                </button>
              </form>
            </DropdownConteudo>
          </Dropdown>
        </div>
      </aside>
    </>
  );
}

function Marca({ rede }: { rede: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className="flex size-8 items-center justify-center rounded-[10px] bg-primary text-[13px] font-bold text-white"
      >
        {inicialMarca}
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-white">{PROJETO.nome}</span>
        <span className="block truncate text-[12px] text-sidebar-muted">{rede}</span>
      </span>
    </div>
  );
}
