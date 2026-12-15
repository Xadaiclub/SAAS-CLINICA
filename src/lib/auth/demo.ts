/** Contas de exemplo usadas no scaffold (e no seletor "Ver como"). */
export const USUARIOS_DEMO = [
  "ana.souza@vitaliacare.com.br",
  "rafael.moraes@vitaliacare.com.br",
  "marta.lima@vitaliacare.com.br",
  "carlos.duarte@vitaliacare.com.br",
] as const;

export const SENHA_DEMO = "clinica123";

/**
 * Modo demonstração (MODO_DEMO=1 no .env): exibe os acessos rápidos e o
 * "Ver como" na tela de login/menu. Em produção NÃO defina a variável —
 * o bloco de demonstração inteiro some da UI.
 */
export function emModoDemo(): boolean {
  return process.env.MODO_DEMO === "1";
}

