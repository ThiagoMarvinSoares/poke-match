import { inkOnLight } from '@/lib/pokemon-ui'

const SEGMENTS = 12

/**
 * Barra segmentada no estilo dos medidores do jogo — blocos cheios em vez de
 * uma barra contínua, que é o que faz a tela parecer um LCD e não uma página.
 */
export function DexMeter({
  label,
  value,
  max,
  color = 'var(--color-dex-text)',
}: {
  label: string
  value: number
  max: number
  color?: string
}) {
  const filled = Math.max(0, Math.min(SEGMENTS, Math.round((value / max) * SEGMENTS)))

  return (
    <div className="flex items-center gap-2">
      <span className="w-[4.25rem] shrink-0 font-pixel text-[8px] uppercase leading-none text-dex-dim">
        {label}
      </span>
      <span className="w-7 shrink-0 text-right font-pixel text-[8px] tabular-nums leading-none text-dex-text">
        {Math.round(value)}
      </span>
      <span
        className="flex min-w-0 flex-1 gap-[2px]"
        role="img"
        aria-label={`${label}: ${Math.round(value)} de ${max}`}
      >
        {Array.from({ length: SEGMENTS }, (_, i) => (
          <span
            key={i}
            className="h-2.5 flex-1 rounded-[1px]"
            style={{
              // a tela é clara: cores pálidas como o cinza do tipo Aço
              // desaparecem no papel se entrarem cruas
              background: i < filled ? inkOnLight(color, 84) : 'var(--color-dex-line)',
            }}
          />
        ))}
      </span>
    </div>
  )
}
