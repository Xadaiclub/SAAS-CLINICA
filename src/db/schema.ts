import { sql } from "drizzle-orm";
import {
  boolean,
  date,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

import { PERFIS } from "@/lib/permissions";

/* ---------- Enums (mesmos nomes das migrations SQL) ---------- */

export const perfilEnum = pgEnum("perfil", PERFIS);
export const statusUnidadeEnum = pgEnum("status_unidade", [
  "ativa",
  "implantacao",
  "inativa",
]);
export const statusUsuarioEnum = pgEnum("status_usuario", [
  "ativo",
  "convite_pendente",
  "inativo",
]);
export const statusAgendamentoEnum = pgEnum("status_agendamento", [
  "agendado",
  "confirmado",
  "atendido",
  "faltou",
  "cancelado",
]);
export const tipoAgendamentoEnum = pgEnum("tipo_agendamento", [
  "primeira_consulta",
  "retorno",
  "exame",
  "avaliacao",
]);

/* ---------- Rede e unidades ---------- */

export const redes = pgTable("redes", {
  id: uuid("id").primaryKey().defaultRandom(),
  nome: text("nome").notNull(),
  slug: text("slug").notNull().unique(),
  criadoEm: timestamp("criado_em", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const unidades = pgTable("unidades", {
  id: uuid("id").primaryKey().defaultRandom(),
  redeId: uuid("rede_id")
    .notNull()
    .references(() => redes.id),
  nome: text("nome").notNull(),
  cidade: text("cidade").notNull(),
  uf: text("uf").notNull(),
  endereco: text("endereco").notNull(),
  telefone: text("telefone"),
  status: statusUnidadeEnum("status").notNull().default("ativa"),
  abertura: date("abertura"),
  criadoEm: timestamp("criado_em", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/* ---------- Profissionais e pacientes ---------- */

export const profissionais = pgTable("profissionais", {
  id: uuid("id").primaryKey().defaultRandom(),
  redeId: uuid("rede_id")
    .notNull()
    .references(() => redes.id),
  unidadeId: uuid("unidade_id")
    .notNull()
    .references(() => unidades.id),
  nome: text("nome").notNull(),
  especialidade: text("especialidade").notNull(),
  conselhoRegistro: text("conselho_registro"),
  telefone: text("telefone"),
  ativo: boolean("ativo").notNull().default(true),
  criadoEm: timestamp("criado_em", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const pacientes = pgTable("pacientes", {
  id: uuid("id").primaryKey().defaultRandom(),
  redeId: uuid("rede_id")
    .notNull()
    .references(() => redes.id),
  unidadeId: uuid("unidade_id")
    .notNull()
    .references(() => unidades.id),
  nome: text("nome").notNull(),
  cpf: text("cpf"),
  telefone: text("telefone"),
  email: text("email"),
  dataNascimento: date("data_nascimento"),
  convenio: text("convenio"),
  alergias: text("alergias").array().notNull().default(sql`'{}'::text[]`),
  condicoesCronicas: text("condicoes_cronicas")
    .array()
    .notNull()
    .default(sql`'{}'::text[]`),
  medicacoesContinuas: text("medicacoes_continuas")
    .array()
    .notNull()
    .default(sql`'{}'::text[]`),
  criadoEm: timestamp("criado_em", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/* ---------- Usuários e perfis ---------- */

export const usuariosPerfis = pgTable("usuarios_perfis", {
  id: uuid("id").primaryKey().defaultRandom(),
  redeId: uuid("rede_id")
    .notNull()
    .references(() => redes.id),
  unidadeId: uuid("unidade_id").references(() => unidades.id),
  profissionalId: uuid("profissional_id").references(() => profissionais.id),
  nome: text("nome").notNull(),
  email: text("email").notNull().unique(),
  perfil: perfilEnum("perfil").notNull(),
  status: statusUsuarioEnum("status").notNull().default("ativo"),
  telefone: text("telefone"),
  avisosEmail: boolean("avisos_email").notNull().default(true),
  avisosWhatsapp: boolean("avisos_whatsapp").notNull().default(true),
  criadoEm: timestamp("criado_em", { withTimezone: true })
    .notNull()
    .defaultNow(),
  ultimoAcesso: timestamp("ultimo_acesso", { withTimezone: true }),
  senhaHash: text("senha_hash"),
  tokenConvite: text("token_convite"),
  tokenExpiraEm: timestamp("token_expira_em", { withTimezone: true }),
});

/* ---------- Agendamentos ---------- */

export const agendamentos = pgTable("agendamentos", {
  id: uuid("id").primaryKey().defaultRandom(),
  redeId: uuid("rede_id")
    .notNull()
    .references(() => redes.id),
  unidadeId: uuid("unidade_id")
    .notNull()
    .references(() => unidades.id),
  pacienteId: uuid("paciente_id")
    .notNull()
    .references(() => pacientes.id),
  profissionalId: uuid("profissional_id")
    .notNull()
    .references(() => profissionais.id),
  iniciaEm: timestamp("inicia_em", { withTimezone: true }).notNull(),
  duracaoMinutos: integer("duracao_minutos").notNull().default(30),
  tipo: tipoAgendamentoEnum("tipo").notNull().default("retorno"),
  status: statusAgendamentoEnum("status").notNull().default("agendado"),
  motivo: text("motivo"),
  criadoEm: timestamp("criado_em", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Rede = typeof redes.$inferSelect;
export type Unidade = typeof unidades.$inferSelect;
export type Profissional = typeof profissionais.$inferSelect;
export type Paciente = typeof pacientes.$inferSelect;
export type UsuarioPerfil = typeof usuariosPerfis.$inferSelect;
export type Agendamento = typeof agendamentos.$inferSelect;

/* ---------- Prontuário ---------- */

export const tipoDocumentoEnum = pgEnum("tipo_documento", [
  "receita",
  "atestado",
]);

export const prontuarioAnotacoes = pgTable("prontuario_anotacoes", {
  id: uuid("id").primaryKey().defaultRandom(),
  redeId: uuid("rede_id")
    .notNull()
    .references(() => redes.id),
  unidadeId: uuid("unidade_id")
    .notNull()
    .references(() => unidades.id),
  pacienteId: uuid("paciente_id")
    .notNull()
    .references(() => pacientes.id),
  consultaId: uuid("consulta_id").references(() => agendamentos.id),
  autorId: uuid("autor_id")
    .notNull()
    .references(() => usuariosPerfis.id),
  queixa: text("queixa").notNull().default(""),
  observacao: text("observacao").notNull().default(""),
  conduta: text("conduta").notNull().default(""),
  criadoEm: timestamp("criado_em", { withTimezone: true })
    .notNull()
    .defaultNow(),
  atualizadoEm: timestamp("atualizado_em", { withTimezone: true })
    .notNull()
    .defaultNow(),
  editavelAte: timestamp("editavel_ate", { withTimezone: true })
    .notNull()
    .default(sql`now() + interval '24 hours'`),
});

export const prontuarioAnotacaoVersoes = pgTable(
  "prontuario_anotacao_versoes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    anotacaoId: uuid("anotacao_id")
      .notNull()
      .references(() => prontuarioAnotacoes.id, { onDelete: "cascade" }),
    versao: integer("versao").notNull(),
    queixa: text("queixa").notNull().default(""),
    observacao: text("observacao").notNull().default(""),
    conduta: text("conduta").notNull().default(""),
    autorId: uuid("autor_id")
      .notNull()
      .references(() => usuariosPerfis.id),
    criadoEm: timestamp("criado_em", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [unique("versao_unica_por_anotacao").on(t.anotacaoId, t.versao)],
);

export const prontuarioDocumentos = pgTable("prontuario_documentos", {
  id: uuid("id").primaryKey().defaultRandom(),
  redeId: uuid("rede_id")
    .notNull()
    .references(() => redes.id),
  unidadeId: uuid("unidade_id")
    .notNull()
    .references(() => unidades.id),
  pacienteId: uuid("paciente_id")
    .notNull()
    .references(() => pacientes.id),
  consultaId: uuid("consulta_id").references(() => agendamentos.id),
  autorId: uuid("autor_id")
    .notNull()
    .references(() => usuariosPerfis.id),
  tipo: tipoDocumentoEnum("tipo").notNull(),
  conteudo: jsonb("conteudo").notNull(),
  criadoEm: timestamp("criado_em", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const prontuarioAnexos = pgTable("prontuario_anexos", {
  id: uuid("id").primaryKey().defaultRandom(),
  redeId: uuid("rede_id")
    .notNull()
    .references(() => redes.id),
  unidadeId: uuid("unidade_id")
    .notNull()
    .references(() => unidades.id),
  pacienteId: uuid("paciente_id")
    .notNull()
    .references(() => pacientes.id),
  anotacaoId: uuid("anotacao_id").references(() => prontuarioAnotacoes.id),
  autorId: uuid("autor_id")
    .notNull()
    .references(() => usuariosPerfis.id),
  nomeOriginal: text("nome_original").notNull(),
  mimeType: text("mime_type").notNull(),
  tamanhoBytes: integer("tamanho_bytes").notNull(),
  caminho: text("caminho").notNull(),
  criadoEm: timestamp("criado_em", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type ProntuarioAnotacao = typeof prontuarioAnotacoes.$inferSelect;
export type ProntuarioAnotacaoVersao = typeof prontuarioAnotacaoVersoes.$inferSelect;
export type ProntuarioDocumento = typeof prontuarioDocumentos.$inferSelect;
export type ProntuarioAnexo = typeof prontuarioAnexos.$inferSelect;
