import type { ReactNode } from 'react'

type Props = {
  children: ReactNode
  /** Quando passados, o d-pad deixa de ser adorno e vira a navegação real. */
  onPrev?: () => void
  onNext?: () => void
  prevLabel?: string
  nextLabel?: string
  /**
   * Estica o aparelho até a altura do pai e deixa a tela ser a parte elástica.
   * O conteúdo passa a mandar rolar dentro do visor (`flex-1 min-h-0`) em vez
   * de esticar a página. Sem isto o aparelho tem a altura do que estiver dentro.
   */
  fill?: boolean
}

/**
 * A carcaça do Pokédex de Kanto: lente azul, os três LEDs, a tela rebaixada
 * atrás do bezel e os controles embaixo.
 *
 * Sem onPrev/onNext o d-pad é adorno e fica escondido de leitores de tela.
 * Com eles, as setas laterais viram botões de verdade.
 */
export function PokedexShell({
  children,
  onPrev,
  onNext,
  prevLabel = 'Anterior',
  nextLabel = 'Próximo',
  fill = false,
}: Props) {
  const interactive = Boolean(onPrev || onNext)
  const stretch = fill ? 'flex min-h-0 flex-1 flex-col' : ''

  return (
    <div className={`dex-shell p-3.5 ${fill ? 'flex h-full min-h-0 flex-col' : ''}`}>
      <div className="flex shrink-0 items-center gap-3 pb-3.5 pl-1">
        <div className="dex-lens size-11 shrink-0 rounded-full" aria-hidden />

        <div className="flex gap-2" aria-hidden>
          {['#e04b4b', '#e8c34a', '#5ecb74'].map((color) => (
            <span
              key={color}
              className="dex-led size-3 rounded-full"
              style={{ background: color, color }}
            />
          ))}
        </div>

        <span className="ml-auto font-pixel text-[9px] tracking-tight text-white/85">
          POKéDEX
        </span>
      </div>

      <div className={`dex-bezel p-2.5 ${stretch}`}>
        <div className={`dex-screen p-3 ${stretch}`}>{children}</div>
      </div>

      <div className="mt-4 flex shrink-0 items-center gap-4 px-1">
        {/* d-pad — só as laterais respondem, que é o que este aparelho navega */}
        <div className="relative size-11 shrink-0">
          <div className="dex-dpad absolute left-0 top-1/2 h-3.5 w-11 -translate-y-1/2 rounded-sm" />
          <div className="dex-dpad absolute left-1/2 top-0 h-11 w-3.5 -translate-x-1/2 rounded-sm" />

          {interactive && (
            <>
              <button
                type="button"
                onClick={onPrev}
                aria-label={prevLabel}
                className="absolute left-0 top-1/2 grid h-3.5 w-3.5 -translate-y-1/2 place-items-center rounded-sm text-[7px] text-white/50 transition active:bg-white/15 active:text-white"
              >
                ◀
              </button>
              <button
                type="button"
                onClick={onNext}
                aria-label={nextLabel}
                className="absolute right-0 top-1/2 grid h-3.5 w-3.5 -translate-y-1/2 place-items-center rounded-sm text-[7px] text-white/50 transition active:bg-white/15 active:text-white"
              >
                ▶
              </button>
            </>
          )}
        </div>

        {/* grade do alto-falante */}
        <div className="flex flex-1 flex-col gap-1.5" aria-hidden>
          {[0, 1, 2, 3].map((line) => (
            <span key={line} className="h-1 rounded-full bg-black/25" />
          ))}
        </div>

        <div className="flex shrink-0 gap-2.5" aria-hidden>
          <span className="dex-button size-5 rounded-full bg-[#2f5fb8]" />
          <span className="dex-button size-5 rounded-full bg-[#c9b23c]" />
        </div>
      </div>
    </div>
  )
}
