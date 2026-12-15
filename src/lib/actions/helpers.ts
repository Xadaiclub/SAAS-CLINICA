import type { EstadoAcao } from "@/components/ui/form-dialog";

export const ok = (mensagem?: string): EstadoAcao => ({
  ok: true,
  mensagem,
});

export const erro = (mensagem: string): EstadoAcao => ({ erro: mensagem });

export function campo(formData: FormData, chave: string): string {
  const valor = formData.get(chave);
  return typeof valor === "string" ? valor.trim() : "";
}

export function opcional(formData: FormData, chave: string): string | null {
  const valor = campo(formData, chave);
  return valor.length > 0 ? valor : null;
}

export function numero(formData: FormData, chave: string, padrao = 30): number {
  const valor = Number(campo(formData, chave));
  return Number.isFinite(valor) && valor > 0 ? valor : padrao;
}
