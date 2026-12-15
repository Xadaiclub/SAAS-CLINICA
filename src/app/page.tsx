import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  CalendarDays,
  FileText,
  Printer,
  ShieldCheck,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getSessao } from "@/lib/auth/server";
import { PROJETO, inicialMarca } from "@/lib/projeto";

export const dynamic = "force-dynamic";

const RECURSOS = [
  {
    icone: CalendarDays,
    titulo: "Agenda sem atrito",
    texto:
      "A recepção marca, confirma e enxerga o dia inteiro em uma tela só.",
  },
  {
    icone: FileText,
    titulo: "Prontuário com memória",
    texto:
      "Anotações por consulta, histórico de versões para auditoria e correção em 24 horas.",
  },
  {
    icone: Printer,
    titulo: "Receitas prontas para imprimir",
    texto:
      "Receitas e atestados gerados no app, em página limpa com o cabeçalho da clínica.",
  },
  {
    icone: ShieldCheck,
    titulo: "Isolado por rede",
    texto:
      "Cada clínica enxerga só o seu mundo — separação garantida no banco de dados.",
  },
];

const PERFIS = [
  {
    perfil: "Recepção",
    texto: "Agenda e confirma consultas, cadastra e encontra pacientes em segundos.",
  },
  {
    perfil: "Profissional",
    texto: "A própria agenda e o prontuário dos pacientes que atende.",
  },
  {
    perfil: "Gestor",
    texto: "A equipe da unidade, indicadores e o acompanhamento das faltas.",
  },
  {
    perfil: "Administrador",
    texto: "Usuários, unidades e as configurações de toda a rede.",
  },
];

export default async function LandingPage() {
  const sessao = await getSessao();
  if (sessao) redirect("/inicio");

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="border-b border-divider">
        <div className="mx-auto flex w-full max-w-[1120px] items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="flex size-8 items-center justify-center rounded-[10px] bg-primary text-[13px] font-bold text-white"
            >
              {inicialMarca}
            </span>
            <span className="text-sm font-semibold">{PROJETO.nome}</span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="#plataforma"
              className="hidden px-3 py-1.5 text-[13px] text-muted-foreground hover:text-foreground sm:block"
            >
              A plataforma
            </Link>
            <Button asChild variant="secondary" size="sm">
              <Link href="/login">Entrar</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1120px] px-6">
        {/* Hero — uma seção por tela */}
        <section className="flex min-h-[70vh] flex-col justify-center py-16">
          <Badge tom="info" className="w-fit">
            Para redes de clínicas
          </Badge>
          <h1 className="mt-5 max-w-[24ch] text-4xl leading-[1.1] font-semibold tracking-[-0.02em] sm:text-5xl">
            {PROJETO.tagline}
          </h1>
          <p className="mt-5 max-w-[56ch] text-base text-muted-foreground">
            {PROJETO.nome} reúne agenda, pacientes e prontuário eletrônico em
            uma plataforma única — com o histórico de cada consulta guardado
            com versões, e cada clínica isolada no banco de dados.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild variant="primary" size="lg">
              <Link href="/login">
                Entrar na plataforma
                <ArrowRight />
              </Link>
            </Button>
            <Button asChild variant="ghost" size="lg">
              <Link href="#plataforma">Conhecer a plataforma</Link>
            </Button>
          </div>
        </section>

        {/* A plataforma — a UI real do produto */}
        <section id="plataforma" className="scroll-mt-20 py-16">
          <h2 className="text-base font-semibold tracking-[-0.01em]">
            A plataforma
          </h2>
          <p className="mt-1 max-w-[60ch] text-sm text-muted-foreground">
            As mesmas telas que a equipe usa no dia a dia — recepção agenda,
            o médico registra e o prontuário guarda cada versão.
          </p>

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            {/* Frame: agenda do dia */}
            <div className="rounded-card border border-divider bg-surface p-5 shadow-card">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Agenda de hoje</p>
                <Badge tom="destaque">Dra. Helena Prado</Badge>
              </div>
              <ul className="mt-4 flex flex-col">
                {[
                  { hora: "08:00", nome: "Enzo P.", status: "Confirmado", tom: "sucesso" as const },
                  { hora: "09:00", nome: "Marina S.", status: "Agendado", tom: "destaque" as const },
                  { hora: "10:30", nome: "Roberto C.", status: "Atendido", tom: "neutro" as const },
                ].map((c) => (
                  <li
                    key={c.hora}
                    className="flex items-center gap-4 border-b border-divider px-1 py-3 last:border-b-0"
                  >
                    <p className="w-12 shrink-0 text-sm font-medium">{c.hora}</p>
                    <p className="min-w-0 flex-1 truncate text-sm">{c.nome}</p>
                    <Badge tom={c.tom} className="shrink-0">
                      {c.status}
                    </Badge>
                  </li>
                ))}
              </ul>
            </div>

            {/* Frame: prontuário */}
            <div className="rounded-card border border-divider bg-surface p-5 shadow-card lg:mt-10">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Prontuário — Marina S.</p>
                <Badge tom="neutro">2 versões</Badge>
              </div>
              <dl className="mt-4 grid gap-3">
                <div>
                  <dt className="text-[12px] tracking-[0.04em] text-muted-foreground uppercase">
                    Queixa
                  </dt>
                  <dd className="mt-0.5 text-sm">
                    Dor lombar há três dias, piora ao levantar peso.
                  </dd>
                </div>
                <div>
                  <dt className="text-[12px] tracking-[0.04em] text-muted-foreground uppercase">
                    Conduta
                  </dt>
                  <dd className="mt-0.5 text-sm">
                    Alongamento domiciliar; retorno em 30 dias.
                  </dd>
                </div>
              </dl>
              <p className="mt-4 text-[13px] text-muted-foreground">
                Editável pelo autor por 24 horas — a versão anterior fica no
                histórico.
              </p>
            </div>
          </div>
        </section>

        {/* Recursos */}
        <section className="py-16">
          <h2 className="text-base font-semibold tracking-[-0.01em]">
            Tudo que a equipe precisa
          </h2>
          <p className="mt-1 max-w-[60ch] text-sm text-muted-foreground">
            Da recepção ao consultório, cada perfil tem o que precisa — e nada
            do que não deve ver.
          </p>
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            {RECURSOS.map((r) => (
              <div key={r.titulo} className="rounded-card border border-divider bg-surface p-6 shadow-card">
                <r.icone className="size-5 text-primary" aria-hidden="true" />
                <h3 className="mt-4 text-base font-semibold">{r.titulo}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{r.texto}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Faixa escura — segurança */}
      <section className="bg-sidebar py-16 text-white">
        <div className="mx-auto w-full max-w-[1120px] px-6">
          <div className="flex items-center gap-3">
            <ShieldCheck className="size-6" aria-hidden="true" />
            <h2 className="text-base font-semibold">Seguro por padrão</h2>
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-3">
            {[
              "Isolamento por rede direto no banco de dados (Row Level Security) — não depende do aplicativo.",
              "Dados de contato mascarados por padrão, com revelação explícita para quem precisa ligar.",
              "Prontuário gravado em transações no banco: um registro nunca fica pela metade.",
            ].map((texto) => (
              <p key={texto} className="text-sm leading-relaxed text-sidebar-foreground">
                {texto}
              </p>
            ))}
          </div>
        </div>
      </section>

      {/* Perfis */}
      <section className="py-16">
        <div className="mx-auto w-full max-w-[1120px] px-6">
          <h2 className="text-base font-semibold tracking-[-0.01em]">
            Cada perfil vê o que precisa
          </h2>
          <p className="mt-1 max-w-[60ch] text-sm text-muted-foreground">
            As permissões derivam de uma matriz única — o que o perfil não pode
            fazer nem aparece na tela.
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PERFIS.map((p) => (
              <div key={p.perfil} className="rounded-card border border-divider bg-surface p-5 shadow-card">
                <Badge tom="sucesso">{p.perfil}</Badge>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {p.texto}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA final */}
      <section className="pb-20">
        <div className="mx-auto w-full max-w-[1120px] px-6">
          <div className="rounded-card border border-divider bg-surface p-10 text-center shadow-card">
            <h2 className="text-2xl font-semibold tracking-[-0.02em]">
              Pronto para organizar o dia da sua clínica?
            </h2>
            <p className="mx-auto mt-3 max-w-[48ch] text-sm text-muted-foreground">
              Sua rede já tem acesso preparado? Entre com o e-mail que o
              administrador cadastrou.
            </p>
            <div className="mt-6 flex justify-center">
              <Button asChild variant="primary" size="lg">
                <Link href="/login">
                  Entrar na plataforma
                  <ArrowRight />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-divider py-8">
        <div className="mx-auto flex w-full max-w-[1120px] flex-wrap items-center justify-between gap-4 px-6">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="flex size-6 items-center justify-center rounded-[8px] bg-primary text-[11px] font-bold text-white"
            >
              {inicialMarca}
            </span>
            <span className="text-sm font-medium">{PROJETO.nome}</span>
          </div>
          <p className="text-[13px] text-muted-foreground">
            © {new Date().getFullYear()} {PROJETO.nome}
          </p>
          <Link
            href="/login"
            className="text-[13px] text-muted-foreground hover:text-foreground"
          >
            Entrar
          </Link>
        </div>
      </footer>
    </div>
  );
}
