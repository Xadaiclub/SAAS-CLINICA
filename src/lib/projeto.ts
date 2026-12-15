/**
 * FONTE ÚNICA da identidade do produto.
 *
 * Trocou o nome/posição do produto? Edite SÓ este arquivo — metadata do
 * layout raiz, marca do menu, tela de login e placeholders herdam.
 */
export const PROJETO = {
  nome: "Prontu",
  /** Sufixo do título padrão das páginas (metadata). */
  tituloPadrao: "Gestão de clínicas e prontuário",
  /** description usada pelos motores de busca e previews de link. */
  descricao:
    "Agenda, pacientes, prontuário e equipe das clínicas — com calma e clareza.",
  /** Frase institucional do painel do login. */
  tagline: "O dia da clínica organizado em um só lugar.",
  diferenciais: [
    "Agenda, pacientes e prontuário em um só lugar.",
    "Cada perfil vê só o que precisa para o seu trabalho.",
    "Dados de pacientes protegidos por rede, unidade e perfil.",
  ],
} as const;

/** Inicial da marca para os badges (Prontu → "P"). */
export const inicialMarca = PROJETO.nome.charAt(0).toUpperCase();
