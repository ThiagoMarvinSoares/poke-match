'use client'

import { useState } from 'react'

import { DexMeter } from '@/components/DexMeter'
import { PokedexShell } from '@/components/PokedexShell'
import { TypeChip } from '@/components/TypeChip'
import { affinityBetween } from '@/lib/match/engine'
import { displayName } from '@/lib/match/narrative'
import { TRAITS, type ScoredPokemon, type TraitVector } from '@/lib/match/types'
import { RARITY_STYLE, STAT_LABEL, inkOnLight, typeColor } from '@/lib/pokemon-ui'
import { regionName } from '@/lib/regions'
import { usePartner } from '@/lib/storage'

const PAGES = ['DADOS', 'STATUS', 'PERFIL', 'HABILID.'] as const

/**
 * A ficha do Pokémon dentro do aparelho, paginada como um Pokédex de verdade.
 * As setas e o d-pad da carcaça trocam de página.
 */
export function PokedexDevice({ pokemon }: { pokemon: ScoredPokemon }) {
  const [page, setPage] = useState(0)
  const partner = usePartner()
  const accent = typeColor(pokemon.types[0])

  const go = (delta: number) =>
    setPage((current) => (current + delta + PAGES.length) % PAGES.length)

  return (
    <PokedexShell
      onPrev={() => go(-1)}
      onNext={() => go(1)}
      prevLabel="Página anterior"
      nextLabel="Próxima página"
    >
      <div className="flex items-baseline justify-between gap-3 border-b border-dex-line pb-2.5">
        <span className="font-pixel text-[10px] text-dex-text">
          Nº {String(pokemon.id).padStart(3, '0')}
        </span>
        <span className="font-pixel text-[8px] text-dex-dim">
          {regionName(pokemon.generation).toUpperCase()}
        </span>
      </div>

      {/* altura fixa para a tela não pular de tamanho a cada página */}
      <div className="min-h-[19rem] py-3">
        {page === 0 && <DataPage pokemon={pokemon} accent={accent} />}
        {page === 1 && <StatusPage pokemon={pokemon} accent={accent} />}
        {page === 2 && (
          <ProfilePage pokemon={pokemon} userTraits={partner?.result.userTraits} />
        )}
        {page === 3 && <AbilitiesPage pokemon={pokemon} />}
      </div>

      {/* navegação da tela */}
      <div className="flex items-center justify-between gap-3 border-t border-dex-line pt-2.5">
        <button
          type="button"
          onClick={() => go(-1)}
          aria-label="Página anterior"
          className="rounded-lg border border-dex-line bg-dex-screen-2 px-2 py-1 font-pixel text-[9px] text-dex-dim transition hover:border-dex-shell/50 hover:text-dex-text"
        >
          ◀
        </button>

        <div className="flex items-center gap-2">
          <span className="font-pixel text-[8px] text-dex-text">{PAGES[page]}</span>
          <span className="flex gap-1" aria-hidden>
            {PAGES.map((name, index) => (
              <span
                key={name}
                className="size-1.5 rounded-full transition-colors"
                style={{
                  background:
                    index === page ? 'var(--color-dex-text)' : 'var(--color-dex-line)',
                }}
              />
            ))}
          </span>
        </div>

        <button
          type="button"
          onClick={() => go(1)}
          aria-label="Próxima página"
          className="rounded-lg border border-dex-line bg-dex-screen-2 px-2 py-1 font-pixel text-[9px] text-dex-dim transition hover:border-dex-shell/50 hover:text-dex-text"
        >
          ▶
        </button>
      </div>
    </PokedexShell>
  )
}

function DataPage({ pokemon, accent }: { pokemon: ScoredPokemon; accent: string }) {
  const readout = [
    { label: 'ALT', value: `${(pokemon.height / 10).toFixed(1)} m` },
    { label: 'PESO', value: `${(pokemon.weight / 10).toFixed(1)} kg` },
    { label: 'HABITAT', value: pokemon.habitat ?? '—' },
    { label: 'CAPTURA', value: String(pokemon.captureRate) },
    {
      label: 'ESTÁGIO',
      value: pokemon.stage === 0 ? 'Base' : `Evolução ${pokemon.stage}`,
    },
    { label: 'RARIDADE', value: RARITY_STYLE[pokemon.rarity].label },
  ]

  return (
    <div className="animate-rise">
      <div className="flex items-center gap-3">
        <div
          className="grid size-28 shrink-0 place-items-center rounded-xl border border-dex-line"
          style={{
            background: `radial-gradient(circle at 50% 60%, color-mix(in oklab, ${accent} 26%, white), white 75%)`,
          }}
        >
          <img
            src={pokemon.sprite}
            alt={displayName(pokemon.name)}
            className="size-24 object-contain"
          />
        </div>

        <div className="min-w-0">
          <h1 className="font-pixel text-[12px] uppercase leading-relaxed text-dex-text">
            {displayName(pokemon.name)}
          </h1>
          {pokemon.genus && (
            <p className="mt-1.5 text-xs text-dex-dim">{pokemon.genus}</p>
          )}
          <div className="mt-2 flex flex-wrap gap-1.5">
            {pokemon.types.map((type) => (
              <TypeChip key={type} type={type} size="sm" />
            ))}
          </div>
        </div>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5">
        {readout.map((row) => (
          <div key={row.label} className="flex items-baseline justify-between gap-2">
            <dt className="font-pixel text-[8px] text-dex-dim">{row.label}</dt>
            <dd className="truncate text-xs capitalize text-dex-text">{row.value}</dd>
          </div>
        ))}
      </dl>

      {pokemon.flavor && (
        <p className="mt-3 border-t border-dex-line pt-2.5 text-[12px] italic leading-relaxed text-dex-dim">
          “{pokemon.flavor}”
        </p>
      )}
    </div>
  )
}

function StatusPage({ pokemon, accent }: { pokemon: ScoredPokemon; accent: string }) {
  return (
    <div className="animate-rise space-y-2.5">
      <p className="font-pixel text-[9px] text-dex-text">STATUS BASE</p>

      {(Object.keys(STAT_LABEL) as (keyof ScoredPokemon['stats'])[]).map((key) => (
        <DexMeter
          key={key}
          label={STAT_LABEL[key]}
          value={pokemon.stats[key]}
          max={200}
          color={accent}
        />
      ))}

      <div className="flex items-baseline justify-between border-t border-dex-line pt-2.5">
        <span className="font-pixel text-[8px] text-dex-dim">TOTAL</span>
        <span className="font-pixel text-[10px] text-dex-text">{pokemon.bst}</span>
      </div>
    </div>
  )
}

function ProfilePage({
  pokemon,
  userTraits,
}: {
  pokemon: ScoredPokemon
  userTraits?: TraitVector
}) {
  const affinity = userTraits ? affinityBetween(userTraits, pokemon.traits) : null

  return (
    <div className="animate-rise space-y-2.5">
      <div className="flex items-baseline justify-between">
        <p className="font-pixel text-[9px] text-dex-text">PERSONALIDADE</p>
        {affinity !== null && (
          <p className="font-pixel text-[9px] text-dex-text">{affinity}%</p>
        )}
      </div>

      {TRAITS.map((trait) => (
        <DexMeter
          key={trait.id}
          label={trait.label}
          value={pokemon.traits[trait.id]}
          max={100}
          color={trait.accent}
        />
      ))}

      <p className="border-t border-dex-line pt-2.5 text-[11px] leading-relaxed text-dex-dim">
        {affinity !== null
          ? `Afinidade de ${affinity}% com o seu perfil, nos seis eixos.`
          : 'Faça o teste para comparar estes eixos com os seus.'}
      </p>
    </div>
  )
}

function AbilitiesPage({ pokemon }: { pokemon: ScoredPokemon }) {
  const { label, color } = RARITY_STYLE[pokemon.rarity]

  return (
    <div className="animate-rise space-y-3">
      <p className="font-pixel text-[9px] text-dex-text">HABILIDADES</p>

      <ul className="space-y-1.5">
        {pokemon.abilities.map((ability) => (
          <li
            key={ability}
            className="flex items-center gap-2 rounded-lg border border-dex-line bg-dex-screen-2 px-2.5 py-2 text-xs capitalize text-dex-text"
          >
            <span className="font-pixel text-[8px] text-dex-dim">▸</span>
            {ability.replace(/-/g, ' ')}
          </li>
        ))}
      </ul>

      <div className="space-y-1.5 border-t border-dex-line pt-3">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-pixel text-[8px] text-dex-dim">RARIDADE</span>
          <span className="text-xs font-semibold" style={{ color: inkOnLight(color, 66) }}>
            {label}
          </span>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-pixel text-[8px] text-dex-dim">GRUPO OVO</span>
          <span className="truncate text-xs capitalize text-dex-text">
            {pokemon.eggGroups.join(', ').replace(/-/g, ' ') || '—'}
          </span>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-pixel text-[8px] text-dex-dim">CRESCIM.</span>
          <span className="text-xs capitalize text-dex-text">
            {pokemon.growthRate.replace(/-/g, ' ')}
          </span>
        </div>
      </div>
    </div>
  )
}
