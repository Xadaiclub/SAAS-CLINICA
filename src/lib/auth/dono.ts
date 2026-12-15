/**
 * Identidade do dono do SaaS — back-office de provisionamento (/redes).
 *
 * Define SAAS_OWNER_EMAIL no .env com o e-mail da conta admin_rede que
 * representa o dono. Se estiver vazio, NINGUÉM provisiona (falha fechada).
 *
 * Por que não está na matriz: a matriz é por PERFIL — e "dono do SaaS" não é
 * um perfil de clínica, é o operador do SaaS. `redes.provisionar` fica em
 * ["admin_rede"] só para o middleware liberar a rota; página e action
 * re-checam aqui (falha em profundidade, espelhando o padrão de 3 barreiras).
 */
export function ehDonoDoSaas(email: string): boolean {
  const dono = (process.env.SAAS_OWNER_EMAIL ?? "").trim().toLowerCase();
  return dono.length > 0 && email.trim().toLowerCase() === dono;
}
