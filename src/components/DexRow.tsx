import Link from 'next/link'

import { Pokeball } from '@/components/Pokeball'
import { TypeChip } from '@/components/TypeChip'
import { displayName } from '@/lib/match/narrative'
import { typeColor } from '@/lib/pokemon-ui'
import type { ScoredPokemon } from '@/lib/match/types'

/** Uma linha da listagem, no formato de entrada de Pokédex. */
export function DexRow({ pokemon }: { pokemon: ScoredPokemon }) {
  return (
    <Link
      href={`/pokedex/${pokemon.name}`}
      className="group flex items-center gap-2.5 rounded-2xl border border-dex-line bg-dex-screen-2 px-2.5 py-2 shadow-[0_1px_2px_rgba(23,35,60,0.06)] transition hover:border-dex-shell/45 hover:shadow-[0_4px_12px_-4px_rgba(23,35,60,0.25)]"
    >
      <span className="w-8 shrink-0 font-pixel text-[9px] leading-none text-dex-dim">
        {String(pokemon.id).padStart(3, '0')}
      </span>

      {/* o disco tingido pelo tipo primário separa a arte do papel do visor */}
      <span
        className="grid size-11 shrink-0 place-items-center rounded-full"
        style={{
          background: `color-mix(in oklab, ${typeColor(pokemon.types[0])} 18%, white)`,
        }}
      >
        <img
          src={pokemon.sprite}
          alt=""
          loading="lazy"
          decoding="async"
          className="size-9 object-contain"
        />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold leading-tight text-dex-text">
          {displayName(pokemon.name)}
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-1">
          {pokemon.types.map((type) => (
            <TypeChip key={type} type={type} size="sm" />
          ))}
        </span>
      </span>

      <Pokeball className="size-4 shrink-0 opacity-30 transition group-hover:opacity-90" />
    </Link>
  )
}
