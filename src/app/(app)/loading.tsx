import { Skeleton } from "@/components/ui/feedback";
import { Card, CardContent } from "@/components/ui/card";

/** Estado de carregamento: mesmas proporções do conteúdo, sem susto. */
export default function Carregando() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 w-72" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="flex flex-col gap-3 py-6">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-7 w-16" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardContent className="flex flex-col gap-4 py-6">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="h-9 w-16" />
              <Skeleton className="h-4 w-48" />
              <Skeleton className="ml-auto h-6 w-20" />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
