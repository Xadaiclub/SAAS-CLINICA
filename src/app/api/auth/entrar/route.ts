import { autenticar } from "@/lib/auth/credenciais";
import {
  chegouPorHttps,
  destinoSeguro,
  marcarAcesso,
  redirecionarComErro,
  redirecionarComSessao,
} from "@/lib/auth/rota";

export const dynamic = "force-dynamic";

/**
 * Login por POST de formulário comum (sem Server Action).
 * Funciona com JavaScript desligado e não depende de IDs de ação gerados,
 * de hidratação do React nem de cabeçalhos de proxy.
 */
export async function POST(request: Request) {
  const formulario = await request.formData().catch(() => null);

  if (!formulario) {
    return redirecionarComErro("Não recebemos o formulário. Tente de novo.");
  }

  const email = String(formulario.get("email") ?? "");
  const senha = String(formulario.get("senha") ?? "");
  const destino = destinoSeguro(
    formulario.get("proxima") ? String(formulario.get("proxima")) : null,
  );

  const resultado = await autenticar({ email, senha });

  if (!resultado.ok) {
    return redirecionarComErro(resultado.erro);
  }

  try {
    await marcarAcesso(resultado.usuarioId);
  } catch {
    // Falhar ao registrar o acesso não pode impedir a pessoa de entrar.
  }

  return redirecionarComSessao(
    destino,
    resultado.usuarioId,
    chegouPorHttps(request),
  );
}
