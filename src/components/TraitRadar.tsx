import { TRAITS, type TraitVector } from '@/lib/match/types'

const CENTER_X = 130
const CENTER_Y = 105
const RADIUS = 68
const LABEL_RADIUS = 88
const RINGS = [25, 50, 75, 100]

export type RadarSeries = {
  label: string
  /** CSS color. Use os tokens --color-series-* para manter a separação CVD. */
  color: string
  vector: TraitVector
}

/** Ponto do eixo `index` a `value`% do raio. O eixo 0 aponta para cima. */
function point(index: number, value: number) {
  const angle = ((-90 + index * 60) * Math.PI) / 180
  const r = (RADIUS * value) / 100
  return [CENTER_X + r * Math.cos(angle), CENTER_Y + r * Math.sin(angle)] as const
}

function polygon(vector: TraitVector) {
  return TRAITS.map((trait, i) => point(i, vector[trait.id]).join(',')).join(' ')
}

export function TraitRadar({
  series,
  ariaLabel,
}: {
  series: RadarSeries[]
  ariaLabel?: string
}) {
  return (
    <div>
      <svg
        viewBox="-24 0 308 210"
        className="w-full"
        role="img"
        aria-label={
          ariaLabel ??
          `Radar de personalidade: ${series.map((s) => s.label).join(' e ')}`
        }
      >
        {RINGS.map((ring) => (
          <polygon
            key={ring}
            points={TRAITS.map((_, i) => point(i, ring).join(',')).join(' ')}
            fill="none"
            stroke="var(--color-line)"
            strokeWidth={ring === 100 ? 1.2 : 0.8}
          />
        ))}

        {TRAITS.map((_, i) => {
          const [x, y] = point(i, 100)
          return (
            <line
              key={i}
              x1={CENTER_X}
              y1={CENTER_Y}
              x2={x}
              y2={y}
              stroke="var(--color-line)"
              strokeWidth="0.8"
            />
          )
        })}

        {/* desenha de trás para frente para a primeira série ficar por cima */}
        {[...series].reverse().map((entry) => (
          <polygon
            key={entry.label}
            points={polygon(entry.vector)}
            fill={entry.color}
            fillOpacity="0.2"
            stroke={entry.color}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        ))}

        {TRAITS.map((trait, i) => {
          const [x, y] = point(i, (LABEL_RADIUS / RADIUS) * 100)
          const anchor = x > CENTER_X + 4 ? 'start' : x < CENTER_X - 4 ? 'end' : 'middle'
          return (
            <text
              key={trait.id}
              x={x}
              y={y}
              textAnchor={anchor}
              dominantBaseline="middle"
              className="fill-text-2 text-[11px] font-medium"
            >
              {trait.label}
            </text>
          )
        })}
      </svg>

      {/* legenda + valores exatos: a identidade nunca depende só da cor */}
      <div className="mt-4 overflow-hidden rounded-2xl border border-line">
        <div
          className="grid items-center gap-x-4 border-b border-line bg-surface-2 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-text-3"
          style={{ gridTemplateColumns: `1fr repeat(${series.length}, auto)` }}
        >
          <span>Eixo</span>
          {series.map((entry) => (
            <span key={entry.label} className="flex items-center gap-1.5 justify-self-end">
              <span className="size-2 rounded-full" style={{ background: entry.color }} />
              {entry.label}
            </span>
          ))}
        </div>

        {TRAITS.map((trait) => (
          <div
            key={trait.id}
            className="grid items-center gap-x-4 border-b border-line/60 px-4 py-2.5 text-sm last:border-b-0"
            style={{ gridTemplateColumns: `1fr repeat(${series.length}, auto)` }}
          >
            <span className="text-text-2">{trait.label}</span>
            {series.map((entry, index) => (
              <span
                key={entry.label}
                className={`justify-self-end tabular-nums font-medium ${
                  index === 0 ? 'text-text' : 'text-text-2'
                }`}
              >
                {Math.round(entry.vector[trait.id])}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
