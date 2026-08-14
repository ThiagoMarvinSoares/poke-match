'use client'

import Link from 'next/link'

import { TraitRadar } from '@/components/TraitRadar'
import { affinityBetween } from '@/lib/match/engine'
import { usePartner } from '@/lib/storage'
import type { TraitVector } from '@/lib/match/types'

/**
 * Mostra a afinidade deste Pokémon com o perfil salvo no navegador.
 *
 * O cálculo roda no cliente porque aqui são só dois vetores de seis números —
 * não precisa do pool inteiro como acontece no match.
 */
export function AffinityWithYou({
  pokemonName,
  pokemonTraits,
}: {
  pokemonName: string
  pokemonTraits: TraitVector
}) {
  const userTraits = usePartner()?.result.userTraits ?? null

  if (!userTraits) {
    return (
      <div className="rounded-3xl border border-line bg-surface p-5">
        <TraitRadar
          series={[
            {
              label: pokemonName,
              color: 'var(--color-series-partner)',
              vector: pokemonTraits,
            },
          ]}
        />
        <Link
          href="/quiz"
          className="mt-4 block rounded-2xl bg-accent px-6 py-3.5 text-center text-sm font-bold text-accent-ink transition active:scale-95"
        >
          Fazer o teste e comparar com você
        </Link>
      </div>
    )
  }

  const affinity = affinityBetween(userTraits, pokemonTraits)

  return (
    <div className="rounded-3xl border border-line bg-surface p-5">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <span className="text-sm text-text-2">Afinidade com você</span>
        <span className="text-2xl font-bold tabular-nums text-accent">{affinity}%</span>
      </div>

      <TraitRadar
        series={[
          { label: 'Você', color: 'var(--color-series-user)', vector: userTraits },
          {
            label: pokemonName,
            color: 'var(--color-series-partner)',
            vector: pokemonTraits,
          },
        ]}
      />
    </div>
  )
}
