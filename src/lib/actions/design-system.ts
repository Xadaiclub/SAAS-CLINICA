"use server";

import { erro, ok } from "@/lib/actions/helpers";
import type { EstadoAcao } from "@/components/ui/form-dialog";

/** Action de exemplo para os diálogos vivos do design system. */
export async function acaoDemonstrativa(
  _estado: EstadoAcao,
  _formData: FormData,
): Promise<EstadoAcao> {
  return ok("Exemplo executado — nenhum dado foi gravado.");
}

/** Exemplo de action que sempre falha — demonstra o Aviso de erro inline. */
export async function acaoDemonstrativaErro(
  _estado: EstadoAcao,
  _formData: FormData,
): Promise<EstadoAcao> {
  return erro("Exemplo de erro — verifique o Aviso vermelho acima do botão.");
}
