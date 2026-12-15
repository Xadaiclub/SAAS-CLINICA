import { getSessao } from "@/lib/auth/server";
import { anexoPorId } from "@/lib/data/prontuario";
import { lerArquivo } from "@/lib/anexos/storage";
import { can } from "@/lib/permissions";

export const dynamic = "force-dynamic";

/**
 * Download de anexo. Rotas de API NÃO passam pelo middleware (matcher exclui
 * /api) — a guarda é toda aqui: sessão + permissão + escopo (anexoPorId já
 * aplica podeVerProntuarioPaciente). Toda falha responde 404 para não
 * revelar a existência do anexo (LGPD).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const sessao = await getSessao();
  if (!sessao || !can(sessao, "prontuario.ver")) {
    return new Response(null, { status: 404 });
  }

  const { id } = await params;
  const anexo = await anexoPorId(sessao, id);
  if (!anexo) return new Response(null, { status: 404 });

  const buffer = await lerArquivo(anexo.caminho);
  if (!buffer) return new Response(null, { status: 404 });

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": anexo.mimeType,
      "Content-Length": String(buffer.byteLength),
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(anexo.nomeOriginal)}`,
      "Cache-Control": "no-store",
    },
  });
}
