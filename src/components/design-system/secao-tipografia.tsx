import { Bloco } from "@/components/design-system/bloco";

/** Amostras da escala tipográfica REAL em uso nas telas. */
export function SecaoTipografia() {
  return (
    <>
      <h2 className="text-base font-semibold">Tipografia</h2>
      <p className="mt-1 max-w-[70ch] text-sm text-muted-foreground">
        Geist Sans (UI) e Geist Mono (código) via <code>next/font</code>. A
        escala abaixo é a que existe — não invente tamanhos.
      </p>
      <div className="mt-4 flex flex-col gap-6">
        <Bloco
          id="tipografia-escala"
          titulo="Escala"
          descricao="Cada amostra é renderizada com o estilo real; o spec aparece ao lado."
        >
          <div className="flex flex-col divide-y divide-divider">
            <div className="flex flex-wrap items-baseline gap-4 py-3">
              <p className="text-2xl font-semibold tracking-[-0.02em]">
                Título de página
              </p>
              <code className="text-[13px] text-muted-foreground">
                text-2xl font-semibold tracking-[-0.02em]
              </code>
            </div>
            <div className="flex flex-wrap items-baseline gap-4 py-3">
              <p className="text-lg font-semibold tracking-[-0.01em]">
                Título de seção
              </p>
              <code className="text-[13px] text-muted-foreground">
                text-lg font-semibold tracking-[-0.01em]
              </code>
            </div>
            <div className="flex flex-wrap items-baseline gap-4 py-3">
              <p className="text-base font-semibold tracking-[-0.01em]">
                Título de card
              </p>
              <code className="text-[13px] text-muted-foreground">
                text-base font-semibold tracking-[-0.01em]
              </code>
            </div>
            <div className="flex flex-wrap items-baseline gap-4 py-3">
              <p className="text-sm">Corpo de texto — o tamanho padrão das telas.</p>
              <code className="text-[13px] text-muted-foreground">text-sm</code>
            </div>
            <div className="flex flex-wrap items-baseline gap-4 py-3">
              <p className="text-[13px] text-muted-foreground">
                Texto secundário, descrições e rodapés de lista.
              </p>
              <code className="text-[13px] text-muted-foreground">
                text-[13px] text-muted-foreground
              </code>
            </div>
            <div className="flex flex-wrap items-baseline gap-4 py-3">
              <p className="text-[12px] tracking-[0.04em] text-muted-foreground uppercase">
                Rótulo de campo
              </p>
              <code className="text-[13px] text-muted-foreground">
                text-[12px] uppercase tracking-[0.04em]
              </code>
            </div>
            <div className="flex flex-wrap items-baseline gap-4 py-3">
              <p className="font-mono text-sm">font-mono — código e tokens</p>
              <code className="text-[13px] text-muted-foreground">
                font-mono text-sm (Geist Mono)
              </code>
            </div>
          </div>
        </Bloco>
        <Bloco
          id="tipografia-regras"
          titulo="Regras"
          descricao="O que mantém a tipografia consistente."
        >
          <ul className="list-disc pl-5 text-sm">
            <li>Números grandes (indicadores) usam o mesmo peso do h1.</li>
            <li>Negrito só em <code>font-medium</code>/<code>font-semibold</code> — nunca bold cru.</li>
            <li>
              Conteúdo clínico com quebras preservadas usa{" "}
              <code>whitespace-pre-line</code>.
            </li>
            <li>Truncamento com <code>truncate</code> só quando o texto completo tem outro caminho (abrir/ver).</li>
          </ul>
        </Bloco>
      </div>
    </>
  );
}
