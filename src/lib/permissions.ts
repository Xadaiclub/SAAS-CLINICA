/**
 * Matriz de permissões — arquivo único.
 * Regra: o que o perfil não pode fazer simplesmente não aparece na tela.
 *
 * Este arquivo é importado pelo middleware (edge) e pelos Server Components,
 * então não pode depender de banco de dados, `next/headers` ou React.
 */

export const PERFIS = [
  "admin_rede",
  "gestor_unidade",
  "medico",
  "recepcao",
] as const;

export type Perfil = (typeof PERFIS)[number];

export const PERFIL_ROTULO: Record<Perfil, string> = {
  admin_rede: "Administrador da rede",
  gestor_unidade: "Gestor da unidade",
  medico: "Profissional",
  recepcao: "Recepção",
};

export const PERFIL_DESCRICAO: Record<Perfil, string> = {
  admin_rede: "Cadastra unidades e usuários e enxerga todas as unidades.",
  gestor_unidade: "Acompanha ocupação, faltas e equipe da própria unidade.",
  medico: "Vê só a própria agenda e o próximo paciente.",
  recepcao: "Agenda e confirma consultas da unidade.",
};

/** Ações do produto. Uma ação = uma permissão verificável. */
export type Acao =
  | "inicio.ver"
  | "agenda.ver"
  | "agenda.criar"
  | "agenda.confirmar"
  | "pacientes.ver"
  | "pacientes.criar"
  | "pacientes.ver_contato"
  | "pacientes.ver_historico"
  | "profissionais.ver"
  | "profissionais.criar"
  | "unidades.ver"
  | "unidades.criar"
  | "usuarios.ver"
  | "usuarios.criar"
  | "usuarios.ver_rede_toda"
  | "indicadores.ver"
  | "atendimento.iniciar"
  | "prontuario.ver"
  | "prontuario.anotar"
  | "prontuario.ficha_editar"
  | "prontuario.anexar"
  | "prontuario.documentar"
  | "configuracoes.ver"
  | "configuracoes.editar"
  | "designsystem.ver"
  | "redes.provisionar";

export const MATRIZ_PERMISSOES: Record<Acao, readonly Perfil[]> = {
  "inicio.ver": PERFIS,
  "agenda.ver": PERFIS,
  "agenda.criar": ["admin_rede", "gestor_unidade", "recepcao"],
  "agenda.confirmar": ["admin_rede", "gestor_unidade", "recepcao"],
  "pacientes.ver": PERFIS,
  "pacientes.criar": ["admin_rede", "gestor_unidade", "recepcao"],
  // LGPD: dados de contato só para quem precisa ligar para o paciente.
  "pacientes.ver_contato": ["admin_rede", "gestor_unidade", "recepcao"],
  // Histórico clínico só para quem cuida do cuidado.
  "pacientes.ver_historico": ["admin_rede", "gestor_unidade", "medico"],
  "profissionais.ver": PERFIS,
  "profissionais.criar": ["admin_rede", "gestor_unidade"],
  "unidades.ver": ["admin_rede"],
  "unidades.criar": ["admin_rede"],
  "usuarios.ver": ["admin_rede", "gestor_unidade"],
  "usuarios.criar": ["admin_rede", "gestor_unidade"],
  "usuarios.ver_rede_toda": ["admin_rede"],
  "indicadores.ver": ["admin_rede", "gestor_unidade"],
  "atendimento.iniciar": ["medico"],
  // Prontuário: leitura para quem cuida do cuidado; escrita só do médico
  // (o autor das anotações). Recepção não vê conteúdo clínico (LGPD).
  "prontuario.ver": ["admin_rede", "gestor_unidade", "medico"],
  "prontuario.anotar": ["medico"],
  "prontuario.ficha_editar": ["medico"],
  "prontuario.anexar": ["medico"],
  "prontuario.documentar": ["medico"],
  "configuracoes.ver": PERFIS,
  "configuracoes.editar": PERFIS,
  // Design system: referência visual viva (material de construção, não
  // funcionalidade de clínica). Admin da rede mantém.
  "designsystem.ver": ["admin_rede"],
  // Provisionamento de novas clínicas (back-office do dono do SaaS).
  // A matriz libera admin_rede para o MIDDLEWARE passar, mas página e action
  // re-checam ehDonoDoSaas() (SAAS_OWNER_EMAIL no .env) — falha fechada.
  "redes.provisionar": ["admin_rede"],
};

export type UsuarioComPerfil = {
  perfil: Perfil;
};

/** Helper único de autorização. */
export function can(
  usuario: UsuarioComPerfil | null | undefined,
  acao: Acao,
): boolean {
  if (!usuario) return false;
  return MATRIZ_PERMISSOES[acao].includes(usuario.perfil);
}

/** Verifica várias ações de uma vez (útil para montar menus). */
export function podeTodas(
  usuario: UsuarioComPerfil | null | undefined,
  acoes: Acao[],
): boolean {
  return acoes.every((acao) => can(usuario, acao));
}

/** Escopo de dados do perfil: rede inteira, uma unidade ou agenda própria. */
export type EscopoDados = "rede" | "unidade" | "agenda_propria";

export const ESCOPO_POR_PERFIL: Record<Perfil, EscopoDados> = {
  admin_rede: "rede",
  gestor_unidade: "unidade",
  recepcao: "unidade",
  medico: "agenda_propria",
};

/** Proteção de rota — usada no middleware e nos Server Components. */
export const ROTAS_PROTEGIDAS: readonly { prefixo: string; acao: Acao }[] = [
  { prefixo: "/inicio", acao: "inicio.ver" },
  { prefixo: "/agenda", acao: "agenda.ver" },
  { prefixo: "/pacientes", acao: "pacientes.ver" },
  { prefixo: "/profissionais", acao: "profissionais.ver" },
  { prefixo: "/unidades", acao: "unidades.ver" },
  { prefixo: "/usuarios", acao: "usuarios.ver" },
  { prefixo: "/configuracoes", acao: "configuracoes.ver" },
  { prefixo: "/atendimento", acao: "prontuario.ver" },
  { prefixo: "/prontuario", acao: "prontuario.ver" },
  { prefixo: "/design-system", acao: "designsystem.ver" },
  { prefixo: "/redes", acao: "redes.provisionar" },
];

export function acaoDaRota(pathname: string): Acao | null {
  const rota = ROTAS_PROTEGIDAS.find(
    (item) => pathname === item.prefixo || pathname.startsWith(`${item.prefixo}/`),
  );
  return rota?.acao ?? null;
}

export const ROTAS_PUBLICAS = ["/login"];
