"use client";

import { Printer } from "lucide-react";

import { Button } from "@/components/ui/button";

/** Única ação primary da página do documento — spec §5.3. */
export function BotaoImprimir() {
  return (
    <Button variant="primary" size="md" onClick={() => window.print()}>
      <Printer />
      Imprimir
    </Button>
  );
}
