import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { BotaoImprimir } from "@/components/prontuario/botao-imprimir";
import { Button } from "@/components/ui/button";
import { exigirPermissao } from "@/lib/auth/server";
import {
  documentoParaImpressao,
  lerConteudoAtestado,
  lerConteudoReceita,
} from "@/lib/data/prontuario";
import {
  dataCurta,
  dataLonga,
  horaCurta,
  idade,
  somarDias,
} from "@/lib/format";

export const metadata = { title: "Documento do prontuário" };

export default async function DocumentoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const sessao = await exigirPermissao("prontuario.ver");
  const { id } = await params;
  const documento = await documentoParaImpressao(sessao, id);
  if (!documento) notFound();

  return (
    <main className="documento mx-auto flex min-h-screen w-full max-w-[720px] flex-col px-8 py-10">
      <div className="nao-imprimir mb-8 flex items-center justify-between">
        {/* Fix da revisão: sempre para a ficha do paciente. O link antigo
            apontava para /atendimento quando o documento tem consulta — mas
            essa tela exige prontuario.anotar (só médico), e gestor/admin que
            abrem o documento caíam em /sem-acesso ao voltar. */}
        <Button asChild variant="ghost" size="md">
          <Link href={`/pacientes/${documento.pacienteId}`}>
            <ArrowLeft />
            Voltar
          </Link>
        </Button>
        <BotaoImprimir />
      </div>

      <header className="border-b border-divider pb-6">
        <p className="text-lg font-semibold">{documento.redeNome}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {documento.unidadeNome} · {documento.unidadeEndereco}
        </p>
      </header>

      <h1 className="mt-8 text-center text-xl font-semibold uppercase tracking-[0.08em]">
        {documento.tipo === "receita" ? "Receituário" : "Atestado médico"}
      </h1>
      <p className="mt-2 text-center text-sm text-muted-foreground">
        Paciente: {documento.pacienteNome} ·{" "}
        {idade(documento.pacienteNascimento)}
      </p>

      {documento.tipo === "receita" ? (
        <CorpoReceita conteudo={documento.conteudo} />
      ) : (
        <CorpoAtestado conteudo={documento.conteudo} />
      )}

      <footer className="mt-auto pt-12 text-center text-sm">
        <p className="border-t border-divider pt-4 font-medium">
          {documento.autorNome}
        </p>
        <p className="mt-1 text-muted-foreground">
          Emitido em {dataLonga(documento.criadoEm)} às{" "}
          {horaCurta(documento.criadoEm)}
        </p>
      </footer>
    </main>
  );
}

function CorpoReceita({ conteudo }: { conteudo: unknown }) {
  const receita = lerConteudoReceita(conteudo);
  if (!receita) notFound(); // jsonb corrompido nunca vira papel impresso
  return (
    <ol className="mt-10 flex flex-col gap-6">
      {receita.itens.map((item, indice) => (
        <li key={indice} className="text-[15px] leading-relaxed">
          <p className="font-medium">
            {indice + 1}. {item.medicamento}
          </p>
          {item.posologia ? <p className="mt-1">{item.posologia}</p> : null}
          {item.instrucoes ? (
            <p className="mt-1 text-muted-foreground">{item.instrucoes}</p>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

function CorpoAtestado({ conteudo }: { conteudo: unknown }) {
  const atestado = lerConteudoAtestado(conteudo);
  if (!atestado) notFound();
  // Truque T12:00:00Z do repo — string YYYY-MM-DD não pode virar Date solta
  // (o fuso -03:00 desfaz um dia). somarDias já opera no mesmo formato.
  const inicio = new Date(`${atestado.inicio}T12:00:00Z`);
  const fim = somarDias(atestado.inicio, atestado.dias - 1);
  return (
    <div className="mt-10 text-[15px] leading-relaxed">
      <p>
        Atesto que o(a) paciente acima esteve sob cuidados médicos
        {atestado.cid ? ` (CID: ${atestado.cid})` : ""} pelo período de{" "}
        {atestado.dias} {atestado.dias === 1 ? "dia" : "dias"}, de{" "}
        {dataLonga(inicio)} a {dataCurta(new Date(`${fim}T12:00:00Z`))}.
      </p>
    </div>
  );
}
