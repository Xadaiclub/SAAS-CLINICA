"use client";

import { toast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";

/** Exemplo vivo do sistema de toasts (design system). */
export function ExemploToast() {
  return (
    <div className="flex flex-wrap gap-3">
      <Button
        variant="secondary"
        size="sm"
        onClick={() => toast("Mensagem de sucesso — ação concluída.", "sucesso")}
      >
        Disparar sucesso
      </Button>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => toast("Mensagem informativa — nada foi gravado.", "info")}
      >
        Disparar info
      </Button>
    </div>
  );
}
