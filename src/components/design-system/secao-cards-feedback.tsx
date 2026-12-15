import { CalendarPlus, Users } from "lucide-react";

import { Bloco } from "@/components/design-system/bloco";
import { Aviso, EstadoCarregandoLista, EstadoErro, EstadoVazio, Skeleton } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

/** Catálogo de cards e feedback. */
export function SecaoCardsFeedback() {
  return (
    <>
      <h2 className="text-base font-semibold">Cards e feedback</h2>
      <p className="mt-1 max-w-[70ch] text-sm text-muted-foreground">
        Card é a unidade visual das telas; feedback sempre diz o próximo passo.
      </p>
      <div className="mt-4 flex flex-col gap-6">
        <Bloco
          id="card"
          titulo="Card"
          descricao="Header (título + descrição + ação à direita via ml-auto) e Content. Sem borda — separação por superfície."
        >
          <Card className="rounded-none border border-divider shadow-none">
            <CardHeader>
              <div>
                <CardTitle>Título do card</CardTitle>
                <CardDescription>
                  Descrição de uma linha explicando o que tem aqui.
                </CardDescription>
              </div>
              <div className="ml-auto">
                <ButtonExemplo />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm">
                Conteúdo livre — listas, grids de campos, texto clínico.
              </p>
            </CardContent>
          </Card>
        </Bloco>

        <Bloco
          id="aviso"
          titulo="Aviso"
          descricao="Mensagem contextual com tom; role=status/alert automático. Sempre com o próximo passo."
        >
          <div className="flex flex-col gap-3">
            <Aviso tom="info">
              Contatos completos ficam com a recepção. Aqui você acompanha as
              consultas.
            </Aviso>
            <Aviso tom="sucesso" titulo="Anotação registrada">
              A consulta foi marcada como atendida.
            </Aviso>
            <Aviso tom="alerta" titulo="Janela encerrada">
              O prazo de edição passou — registre uma nova anotação para corrigir.
            </Aviso>
            <Aviso tom="erro" titulo="Não foi possível salvar">
              Verifique os campos destacados e tente novamente.
            </Aviso>
          </div>
        </Bloco>

        <Bloco
          id="estado-vazio"
          titulo="EstadoVazio"
          descricao="Completo (com ícone e área ampla) e compacto (cards secundários). Sempre diz o que fazer a seguir."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-card border border-divider">
              <EstadoVazio
                icone={Users}
                titulo="Nenhum paciente encontrado"
                descricao="Ajuste a busca ou cadastre um novo paciente."
              />
            </div>
            <div className="rounded-card border border-divider">
              <EstadoVazio
                compacto
                titulo="Nenhum anexo"
                descricao="Exames e laudos digitalizados aparecem aqui."
              />
            </div>
          </div>
        </Bloco>

        <Bloco
          id="estado-erro-carregando"
          titulo="EstadoErro · Carregando · Skeleton"
          descricao="Erro tem ação de retry; carregamento reserva o espaço (sem CLS)."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <EstadoErro descricao="Falha ao carregar a lista de pacientes." />
            <EstadoCarregandoLista linhas={3} />
            <div className="rounded-card border border-divider p-4">
              <div className="flex items-center gap-3">
                <Skeleton className="size-10 rounded-full" />
                <Skeleton className="h-4 w-40" />
              </div>
            </div>
          </div>
        </Bloco>
      </div>
    </>
  );
}

function ButtonExemplo() {
  return (
    <Button asChild variant="secondary">
      <a href="#card">
        <CalendarPlus className="size-4" />
        Ação
      </a>
    </Button>
  );
}
