"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { FormDialog, type EstadoAcao } from "@/components/ui/form-dialog";
import { Field, Select } from "@/components/ui/form";
import { criarAgendamento } from "@/lib/actions/agendamentos";
import type { EstadoAcao as Estado } from "@/components/ui/form-dialog";

type Opcao = { id: string; nome: string; complemento?: string };

export function NovoAgendamentoDialog({
  pacientes,
  profissionais,
  unidades,
  unidadeFixa,
  variante = "primary",
  rotulo = "Agendar consulta",
  abrirAutomaticamente = false,
  pacienteInicial,
}: {
  pacientes: Opcao[];
  profissionais: Opcao[];
  unidades: Opcao[];
  unidadeFixa: string | null;
  variante?: "primary" | "secondary";
  rotulo?: string;
  abrirAutomaticamente?: boolean;
  pacienteInicial?: string;
}) {
  const router = useRouter();
  const params = useSearchParams();

  // Atalho da sidebar: /agenda?novo=1 abre o formulário pronto.
  useEffect(() => {
    if (params.get("novo") === "1") {
      router.replace("/agenda", { scroll: false });
    }
  }, [params, router]);

  const acao = criarAgendamento as unknown as (
    estado: Estado,
    formData: FormData,
  ) => Promise<EstadoAcao>;

  return (
    <FormDialog
      acao={acao}
      rotuloBotao={rotulo}
      titulo="Agendar consulta"
      descricao="Escolha o paciente, o profissional e o horário. Em segundos está marcado."
      variant={variante}
      rotuloSubmit="Marcar consulta"
      largura="max-w-xl"
      abrirAutomaticamente={abrirAutomaticamente}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Paciente" htmlFor="pacienteId" className="sm:col-span-2">
          <Select
            id="pacienteId"
            name="pacienteId"
            required
            defaultValue={pacienteInicial ?? ""}
          >
            <option value="" disabled>
              Escolha o paciente
            </option>
            {pacientes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome}
              </option>
            ))}
          </Select>
        </Field>

        {unidadeFixa ? (
          <input type="hidden" name="unidadeId" value={unidadeFixa} />
        ) : (
          <Field label="Unidade" htmlFor="unidadeId">
            <Select id="unidadeId" name="unidadeId" required defaultValue="">
              <option value="" disabled>
                Escolha a unidade
              </option>
              {unidades.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nome}
                </option>
              ))}
            </Select>
          </Field>
        )}

        <Field label="Profissional" htmlFor="profissionalId">
          <Select id="profissionalId" name="profissionalId" required defaultValue="">
            <option value="" disabled>
              Escolha o profissional
            </option>
            {profissionais.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome} · {p.complemento}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Data" htmlFor="data">
          <input
            id="data"
            name="data"
            type="date"
            required
            className="min-h-11 w-full rounded-control bg-surface px-3 text-sm shadow-card outline-offset-2 focus-visible:outline-2 focus-visible:outline-primary"
          />
        </Field>

        <Field label="Hora" htmlFor="hora">
          <input
            id="hora"
            name="hora"
            type="time"
            required
            defaultValue="08:00"
            step={900}
            className="min-h-11 w-full rounded-control bg-surface px-3 text-sm shadow-card outline-offset-2 focus-visible:outline-2 focus-visible:outline-primary"
          />
        </Field>

        <Field label="Tipo" htmlFor="tipo">
          <Select id="tipo" name="tipo" defaultValue="retorno">
            <option value="primeira_consulta">Primeira consulta</option>
            <option value="retorno">Retorno</option>
            <option value="exame">Exame</option>
            <option value="avaliacao">Avaliação</option>
          </Select>
        </Field>

        <Field label="Duração" htmlFor="duracao">
          <Select id="duracao" name="duracao" defaultValue="30">
            <option value="30">30 minutos</option>
            <option value="45">45 minutos</option>
            <option value="60">60 minutos</option>
          </Select>
        </Field>

        <Field
          label="Motivo (opcional)"
          htmlFor="motivo"
          className="sm:col-span-2"
          ajuda="O paciente não vê este campo. Ex.: retorna para avaliar pressão."
        >
          <input
            id="motivo"
            name="motivo"
            type="text"
            placeholder="Ex.: revisar exames de sangue"
            className="min-h-11 w-full rounded-control bg-surface px-3 text-sm shadow-card outline-offset-2 focus-visible:outline-2 focus-visible:outline-primary"
          />
        </Field>
      </div>
    </FormDialog>
  );
}
