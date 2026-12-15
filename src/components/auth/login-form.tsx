import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/form";
import { Aviso } from "@/components/ui/feedback";
import { VerificaCookie } from "@/components/auth/verifica-cookie";
import { PERFIL_ROTULO, type Perfil } from "@/lib/permissions";

const EXEMPLOS: { email: string; nome: string; perfil: Perfil }[] = [
  { email: "ana.souza@vitaliacare.com.br", nome: "Ana Souza", perfil: "recepcao" },
  {
    email: "rafael.moraes@vitaliacare.com.br",
    nome: "Dr. Rafael Moraes",
    perfil: "medico",
  },
  {
    email: "marta.lima@vitaliacare.com.br",
    nome: "Marta Lima",
    perfil: "gestor_unidade",
  },
  {
    email: "carlos.duarte@vitaliacare.com.br",
    nome: "Carlos Duarte",
    perfil: "admin_rede",
  },
];

/**
 * Formulário com HTML nativo: um POST para /api/auth/entrar.
 * Sem JavaScript funciona igual — importante para a recepção no telefone.
 *
 * `modoDemo` (MODO_DEMO=1 no .env) exibe os acessos rápidos e a senha de
 * exemplo. Em produção o bloco inteiro some — a tela fica só e-mail/senha.
 */
export function LoginForm({
  proxima,
  erro,
  emailInformado,
  senhaFixa,
  modoDemo = false,
}: {
  proxima: string;
  erro?: string;
  emailInformado?: string;
  senhaFixa: boolean;
  modoDemo?: boolean;
}) {
  return (
    <div className="flex flex-col gap-6">
      {erro ? (
        <Aviso tom="erro" titulo="Não foi possível entrar">
          {erro}
        </Aviso>
      ) : null}

      <VerificaCookie />

      <form action="/api/auth/entrar" method="POST" className="flex flex-col gap-4">
        <input type="hidden" name="proxima" value={proxima} />
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">E-mail</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            defaultValue={emailInformado}
            placeholder="nome@suaclinica.com.br"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="senha">Senha</Label>
          <Input
            id="senha"
            name="senha"
            type="password"
            autoComplete="current-password"
            required
            defaultValue={modoDemo && !senhaFixa ? "clinica123" : undefined}
            placeholder="••••••••"
          />
        </div>

        <Button type="submit" variant="primary" size="lg" block>
          Entrar
        </Button>
      </form>

      {modoDemo ? (
        <div className="rounded-card bg-muted p-4">
          <p className="text-[13px] text-muted-foreground">
            Contas de exemplo. Toque em um nome e você já entra —{" "}
            {senhaFixa ? (
              <>
                a senha é{" "}
                <span className="font-medium text-foreground">clinica123</span>.
              </>
            ) : (
              <>
                nesta demonstração qualquer senha com 4 letras ou mais funciona
                (ex.: <span className="font-medium text-foreground">clinica123</span>).
              </>
            )}
          </p>
          <form action="/api/auth/entrar" method="POST" className="mt-3">
            <input type="hidden" name="senha" value="clinica123" />
            <input type="hidden" name="proxima" value={proxima} />
            <div className="flex flex-wrap gap-2">
              {EXEMPLOS.map((exemplo) => (
                <Button
                  key={exemplo.email}
                  type="submit"
                  name="email"
                  value={exemplo.email}
                  variant="secondary"
                  size="sm"
                >
                  {exemplo.nome}
                  <span className="text-[11px] font-normal text-muted-foreground">
                    {PERFIL_ROTULO[exemplo.perfil].split(" ")[0]}
                  </span>
                </Button>
              ))}
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
