import Link from 'next/link'
import { notFound } from 'next/navigation'

import { AffinityWithYou } from '@/components/AffinityWithYou'
import { DexBackdrop } from '@/components/DexBackdrop'
import { PokedexDevice } from '@/components/PokedexDevice'
import { displayName } from '@/lib/match/narrative'
import { findByName, getPool } from '@/lib/match/pool'

export async function generateMetadata({ params }: PageProps<'/pokedex/[name]'>) {
  const { name } = await params
  const pokemon = findByName(name)

  return {
    title: pokemon ? `${displayName(pokemon.name)} — Pokédex` : 'Pokémon não encontrado',
    description: pokemon?.flavor,
  }
}

export default async function PokemonPage({ params }: PageProps<'/pokedex/[name]'>) {
  const { name } = await params
  const pokemon = findByName(name)
  if (!pokemon) notFound()

  // vizinhos por número, para percorrer a Pokédex sem voltar para a lista
  const pool = getPool()
  const index = pool.findIndex((p) => p.id === pokemon.id)
  const previous = index > 0 ? pool[index - 1] : null
  const next = index < pool.length - 1 ? pool[index + 1] : null

  return (
    <main className="app-shell relative isolate min-h-dvh px-4 pb-28 pt-6">
      <DexBackdrop />

      <div className="mb-4 flex items-center justify-between gap-3">
        <Link
          href="/pokedex"
          className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-3.5 py-2 font-pixel text-[8px] text-text-2 transition active:scale-95"
        >
          ◀ POKÉDEX
        </Link>

        <div className="flex gap-2">
          {previous && (
            <Link
              href={`/pokedex/${previous.name}`}
              aria-label={`Anterior: ${displayName(previous.name)}`}
              className="grid size-9 place-items-center rounded-xl border border-line bg-surface font-pixel text-[8px] text-text-2 transition active:scale-95"
            >
              ◀
            </Link>
          )}
          {next && (
            <Link
              href={`/pokedex/${next.name}`}
              aria-label={`Próximo: ${displayName(next.name)}`}
              className="grid size-9 place-items-center rounded-xl border border-line bg-surface font-pixel text-[8px] text-text-2 transition active:scale-95"
            >
              ▶
            </Link>
          )}
        </div>
      </div>

      <PokedexDevice pokemon={pokemon} />

      <section className="mt-8">
        <h2 className="text-lg font-bold">Comparação com você</h2>
        <p className="mb-4 mt-1 text-sm text-text-2">
          Os seis eixos de {displayName(pokemon.name)} sobrepostos aos seus.
        </p>
        <AffinityWithYou
          pokemonName={displayName(pokemon.name)}
          pokemonTraits={pokemon.traits}
        />
      </section>

      <Link
        href="/pokedex"
        className="mt-8 block rounded-2xl border border-line bg-surface py-4 text-center font-semibold transition active:scale-95"
      >
        Voltar para a Pokédex
      </Link>
    </main>
  )
}
