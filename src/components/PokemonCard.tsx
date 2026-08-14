import Link from 'next/link'

import { TypeIcon } from '@/components/TypeIcon'
import { displayName } from '@/lib/match/narrative'
import { RARITY_STYLE, TYPE_LABEL, typeColor, typeGradient } from '@/lib/pokemon-ui'
import type { ScoredPokemon } from '@/lib/match/types'

/** O chip de tipo das superfícies escuras. Para a tela clara, use `TypeChip`. */
export function TypeBadge({ type, size = 'md' }: { type: string; size?: 'sm' | 'md' }) {
  const color = typeColor(type)
  const small = size === 'sm'

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-medium ${
        small ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs'
      }`}
      style={{ borderColor: `${color}66`, background: `${color}22`, color }}
    >
      <TypeIcon type={type} className={small ? 'size-2.5' : 'size-3'} />
      {TYPE_LABEL[type] ?? type}
    </span>
  )
}

export function RarityBadge({ rarity }: { rarity: ScoredPokemon['rarity'] }) {
  const { label, color } = RARITY_STYLE[rarity]

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium"
      style={{ borderColor: `${color}55`, background: `${color}1a`, color }}
    >
      <span className="size-1.5 rounded-full" style={{ background: color }} />
      {label}
    </span>
  )
}

export function PokemonCard({ pokemon }: { pokemon: ScoredPokemon }) {
  return (
    <Link
      href={`/pokedex/${pokemon.name}`}
      className="group relative overflow-hidden rounded-3xl border border-line bg-surface p-3 transition-transform active:scale-[0.97]"
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{ background: typeGradient(pokemon.types) }}
      />

      <div className="relative">
        <span className="text-[11px] font-semibold tabular-nums text-text-3">
          Nº {String(pokemon.id).padStart(4, '0')}
        </span>

        <img
          src={pokemon.sprite}
          alt={displayName(pokemon.name)}
          loading="lazy"
          decoding="async"
          className="mx-auto size-24 object-contain drop-shadow-lg transition-transform duration-300 group-hover:scale-110"
        />

        <p className="truncate text-center text-sm font-semibold">
          {displayName(pokemon.name)}
        </p>

        <div className="mt-1.5 flex flex-wrap justify-center gap-1">
          {pokemon.types.map((type) => (
            <TypeBadge key={type} type={type} size="sm" />
          ))}
        </div>
      </div>
    </Link>
  )
}
