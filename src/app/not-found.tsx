import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card";

export default function NaoEncontrado() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <Card className="max-w-lg">
        <CardContent className="flex flex-col gap-4 py-2">
          <CardTitle>Não encontramos esta página</CardTitle>
          <CardDescription>
            O link pode estar antigo ou o registro saiu da sua unidade. Volte para o
            início e procure pelo paciente na lupa.
          </CardDescription>
          <div className="mt-2 flex gap-3">
            <Button asChild variant="primary" size="md">
              <Link href="/inicio">Voltar para o início</Link>
            </Button>
            <Button asChild variant="ghost" size="md">
              <Link href="/pacientes">Buscar paciente</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
