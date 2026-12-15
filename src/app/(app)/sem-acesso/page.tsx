import Link from "next/link";
import { ShieldAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata = { title: "Acesso restrito" };

export default function SemAcessoPage() {
  return (
    <Card className="mx-auto max-w-xl">
      <CardHeader>
        <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <ShieldAlert className="size-5" />
        </span>
        <CardTitle className="text-xl">Essa área não é para o seu perfil</CardTitle>
        <CardDescription>
          Cada papel na clínica vê o que precisa. Se você precisa de algo que não está
          aparecendo, fale com o gestor da sua unidade — ele cria ou ajusta o acesso em
          poucos minutos.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-3">
        <Button asChild variant="primary" size="md">
          <Link href="/inicio">Voltar para o início</Link>
        </Button>
        <Button asChild variant="ghost" size="md">
          <Link href="/configuracoes">Ver meu perfil de acesso</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
