import { STAT_LABEL } from '@/lib/pokemon-ui'
import type { PokemonRecord } from '@/lib/match/types'

/** Teto da escala. O maior base stat do jogo é 255 (HP do Blissey). */
const SCALE_MAX = 200

type Props = {
  stats: PokemonRecord['stats']
  color: string
}

export function StatBars({ stats, color }: Props) {
  return (
    <div className="space-y-2.5">
      {(Object.keys(STAT_LABEL) as (keyof PokemonRecord['stats'])[]).map((key) => {
        const value = stats[key]
        const width = Math.min(100, (value / SCALE_MAX) * 100)

        return (
          <div key={key} className="grid grid-cols-[5.5rem_2.5rem_1fr] items-center gap-3">
            <span className="text-xs text-text-3">{STAT_LABEL[key]}</span>
            <span className="text-right text-sm font-semibold tabular-nums text-text">
              {value}
            </span>
            <div className="h-2 overflow-hidden rounded-full bg-surface-2">
              <div
                className="h-full rounded-full transition-[width] duration-700"
                style={{ width: `${width}%`, background: color }}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}
