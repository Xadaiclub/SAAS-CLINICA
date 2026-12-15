/**
 * Formatação pt-BR. Dados de saúde são sensíveis (LGPD):
 * CPF, telefone e e-mail aparecem mascarados nas listas.
 */

const TZ = "America/Sao_Paulo";

/** Brasil não tem horário de verão desde 2019: offset fixo é seguro. */
const OFFSET_BRT = "-03:00";

/** Junta "2026-03-14" + "08:30" em um instante no fuso de São Paulo. */
export function dataHoraLocal(dia: string, hora: string): Date {
  return new Date(`${dia}T${hora.length === 5 ? hora : `${hora}:00`}${OFFSET_BRT}`);
}

/** Limites de um dia clínico, no fuso de São Paulo. */
export function limitesDoDia(dia: string): { inicio: Date; fim: Date } {
  return {
    inicio: new Date(`${dia}T00:00:00${OFFSET_BRT}`),
    fim: new Date(`${dia}T23:59:59.999${OFFSET_BRT}`),
  };
}

/** Segunda-feira da semana do dia informado (semana começa na segunda). */
export function segundaDaSemana(dia: string): string {
  const base = new Date(`${dia}T12:00:00Z`);
  const diaSemana = (base.getUTCDay() + 6) % 7; // 0 = segunda
  base.setUTCDate(base.getUTCDate() - diaSemana);
  return base.toISOString().slice(0, 10);
}

export function somarDias(dia: string, dias: number): string {
  const base = new Date(`${dia}T12:00:00Z`);
  base.setUTCDate(base.getUTCDate() + dias);
  return base.toISOString().slice(0, 10);
}

export function mascaraCpf(cpf: string | null | undefined): string {
  if (!cpf) return "—";
  const digitos = cpf.replace(/\D/g, "").padStart(11, "*");
  return `***.${digitos.slice(3, 6)}.${digitos.slice(6, 9)}-**`;
}

export function cpfCompleto(cpf: string | null | undefined): string {
  if (!cpf) return "—";
  const d = cpf.replace(/\D/g, "");
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9, 11)}`;
}

export function mascaraTelefone(telefone: string | null | undefined): string {
  if (!telefone) return "—";
  const d = telefone.replace(/\D/g, "");
  if (d.length < 10) return "(**) ****-****";
  return `(${d.slice(0, 2)}) ****-${d.slice(-4)}`;
}

export function telefoneCompleto(telefone: string | null | undefined): string {
  if (!telefone) return "—";
  const d = telefone.replace(/\D/g, "");
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return telefone;
}

export function mascaraEmail(email: string | null | undefined): string {
  if (!email) return "—";
  const [usuario, dominio] = email.split("@");
  if (!dominio) return email;
  const visivel = usuario.slice(0, 2);
  return `${visivel}${"*".repeat(Math.max(usuario.length - 2, 2))}@${dominio}`;
}

export function dataCurta(data: Date | string): string {
  const d = typeof data === "string" ? new Date(data) : data;
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    timeZone: TZ,
  }).format(d);
}

/** Dia, mês e ano — data de nascimento exata e afins. */
export function dataCompleta(data: Date | string): string {
  const d = typeof data === "string" ? new Date(data) : data;
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: TZ,
  }).format(d);
}

export function dataLonga(data: Date | string): string {
  const d = typeof data === "string" ? new Date(data) : data;
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    timeZone: TZ,
  }).format(d);
}

export function horaCurta(data: Date | string): string {
  const d = typeof data === "string" ? new Date(data) : data;
  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TZ,
  }).format(d);
}

export function idade(dataNascimento: string | Date | null): string {
  if (!dataNascimento) return "—";
  const nascimento =
    typeof dataNascimento === "string"
      ? new Date(`${dataNascimento.slice(0, 10)}T12:00:00Z`)
      : dataNascimento;
  const hoje = new Date();
  let anos = hoje.getUTCFullYear() - nascimento.getUTCFullYear();
  const m = hoje.getUTCMonth() - nascimento.getUTCMonth();
  if (m < 0 || (m === 0 && hoje.getUTCDate() < nascimento.getUTCDate())) anos--;
  return `${anos} anos`;
}

/** Chave de dia (YYYY-MM-DD) no fuso de São Paulo. */
export function chaveDia(data: Date = new Date()): string {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(data);
  return partes;
}

export function dataIsoParaInput(data: Date = new Date()): string {
  return chaveDia(data);
}

export function iniciaisNome(nome: string): string {
  const partes = nome.trim().split(/\s+/);
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

export function tituloDoDia(data: Date): string {
  const hoje = chaveDia();
  const alvo = chaveDia(data);
  if (hoje === alvo) return "Hoje";
  const ontem = new Date();
  ontem.setDate(ontem.getDate() - 1);
  if (chaveDia(ontem) === alvo) return "Ontem";
  const amanha = new Date();
  amanha.setDate(amanha.getDate() + 1);
  if (chaveDia(amanha) === alvo) return "Amanhã";
  return dataLonga(data);
}

export function statusAgendamentoRotulo(status: string): string {
  const mapa: Record<string, string> = {
    agendado: "Agendado",
    confirmado: "Confirmado",
    atendido: "Atendido",
    faltou: "Faltou",
    cancelado: "Cancelado",
  };
  return mapa[status] ?? status;
}

export function saudacaoPorHorario(agora: Date = new Date()): string {
  const hora = Number(
    new Intl.DateTimeFormat("pt-BR", {
      hour: "2-digit",
      hour12: false,
      timeZone: TZ,
    }).format(agora),
  );
  if (hora < 12) return "Bom dia";
  if (hora < 18) return "Boa tarde";
  return "Boa noite";
}

/** Tamanho de arquivo legível (anexos do prontuário). */
export function tamanhoArquivo(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
