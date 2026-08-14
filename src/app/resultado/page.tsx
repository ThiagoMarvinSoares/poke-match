'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

import { Pokeball } from '@/components/Pokeball'
import { RarityBadge, TypeBadge } from '@/components/PokemonCard'
import { StatBars } from '@/components/StatBars'
import { TraitRadar } from '@/components/TraitRadar'
import {
  archetypeOf,
  displayName,
  levelLabel,
  topAlignments,
} from '@/lib/match/narrative'
import {
  ENVIRONMENTS,
  ENVIRONMENT_LABEL,
  dominantEnvironment,
} from '@/lib/match/environment'
import { TRAIT_BY_ID } from '@/lib/match/types'
import { typeColor, typeGradient } from '@/lib/pokemon-ui'
import { regionName } from '@/lib/regions'
import { usePartner } from '@/lib/storage'

type Phase = 'ball' | 'burst' | 'reveal'

export default function ResultPage() {
  const partner = usePartner()
  const [phase, setPhase] = useState<Phase>('ball')

  useEffect(() => {
    const burst = setTimeout(() => setPhase('burst'), 1700)
    const reveal = setTimeout(() => setPhase('reveal'), 2150)
    return () => {
      clearTimeout(burst)
      clearTimeout(reveal)
    }
  }, [])

  // A pokébola é o estado de carregamento e a abertura da animação ao mesmo
  // tempo, então serve de render inicial no servidor — nada de tela branca.
  if (phase !== 'reveal') {
    const glow = partner ? typeColor(partner.result.pokemon.types[0]) : '#ffcb05'

    return (
      <main className="app-shell flex min-h-dvh flex-col items-center justify-center px-6">
        <div className="relative">
          <div
            className="absolute -inset-16 rounded-full blur-3xl transition-opacity duration-500"
            style={{ background: `${glow}44`, opacity: phase === 'burst' ? 1 : 0.3 }}
          />
          <Pokeball className="relative size-32 animate-[shake_0.55s_ease-in-out_3]" />
          {phase === 'burst' && (
            <div className="absolute inset-0 animate-flash rounded-full bg-white" />
          )}
        </div>
        <p className="mt-12 text-sm text-text-3">Alguém escolheu você...</p>
      </main>
    )
  }

  // caiu direto na URL sem ter feito o teste
  if (!partner) {
    return (
      <main className="app-shell flex min-h-dvh flex-col items-center justify-center px-6 text-center">
        <Pokeball className="size-24 opacity-40" />
        <h1 className="mt-8 text-2xl font-bold">Nenhum parceiro por aqui</h1>
        <p className="mt-2 max-w-xs text-sm text-text-2">
          Responda as trinta perguntas para descobrir qual Pokémon combina com você.
        </p>
        <Link
          href="/quiz"
          className="mt-8 w-full max-w-xs rounded-2xl bg-accent px-8 py-4 font-bold text-accent-ink transition active:scale-95"
        >
          Fazer o teste
        </Link>
      </main>
    )
  }

  const { result } = partner
  const pokemon = result.pokemon
  const accent = typeColor(pokemon.types[0])
  const archetype = archetypeOf(result.userTraits)
  const reasons = topAlignments(result, 3)
  const partnerEnvironment = dominantEnvironment(pokemon.environment)
  const partnerRegion = partner.region ? regionName(partner.region) : null

  return (
    <main className="app-shell min-h-dvh pb-12">
      {/* ---------------------------------------------------------- herói */}
      <section className="relative overflow-hidden px-5 pb-8 pt-10">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[26rem]"
          style={{ background: typeGradient(pokemon.types) }}
        />
        <div
          className="pointer-events-none absolute left-1/2 top-16 size-72 -translate-x-1/2 rounded-full blur-3xl"
          style={{ background: `${accent}33` }}
        />

        <div className="relative text-center">
          <p className="animate-rise text-sm font-medium text-text-2">
            {partner.name ? `${partner.name}, seu parceiro é` : 'Seu parceiro é'}
          </p>

          <img
            src={pokemon.sprite}
            alt={displayName(pokemon.name)}
            className="mx-auto -my-2 size-64 animate-pop object-contain drop-shadow-2xl"
          />

          <p className="animate-rise text-xs font-semibold tabular-nums text-text-3">
            Nº {String(pokemon.id).padStart(4, '0')}
          </p>
          <h1 className="animate-rise text-4xl font-bold [animation-delay:60ms]">
            {displayName(pokemon.name)}
          </h1>
          {pokemon.genus && (
            <p className="mt-1 animate-rise text-sm text-text-2 [animation-delay:100ms]">
              {pokemon.genus}
            </p>
          )}

          <div className="mt-4 flex animate-rise flex-wrap items-center justify-center gap-2 [animation-delay:140ms]">
            {pokemon.types.map((type) => (
              <TypeBadge key={type} type={type} />
            ))}
            <RarityBadge rarity={pokemon.rarity} />
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------ afinidade */}
      <section className="px-5">
        <div className="flex animate-rise items-center gap-5 rounded-3xl border border-line bg-surface p-5 [animation-delay:180ms]">
          <AffinityRing value={result.affinity} color={accent} />
          <div className="min-w-0">
            <p className="text-sm font-semibold">de compatibilidade com você</p>

            {result.context === null ? (
              <p className="mt-1 text-[13px] leading-relaxed text-text-2">
                Entre as 1.025 espécies, {displayName(pokemon.name)} ficou entre as que
                menos se distanciam do seu perfil nos seis eixos.
              </p>
            ) : (
              <dl className="mt-2 space-y-1 text-[13px]">
                <div className="flex items-baseline justify-between gap-2">
                  <dt className="text-text-2">Personalidade</dt>
                  <dd className="font-semibold tabular-nums">
                    {Math.round(result.personality)}%
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <dt className="text-text-2">Ambiente e região</dt>
                  <dd className="font-semibold tabular-nums">
                    {Math.round(result.context)}%
                  </dd>
                </div>
              </dl>
            )}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------ por que ele */}
      <section className="mt-8 px-5">
        <h2 className="text-lg font-bold">Por que ele?</h2>
        <p className="mt-1 text-sm text-text-2">
          Você é <strong className="text-text">{archetype.title}</strong>.{' '}
          {archetype.tagline}
        </p>

        {/* o canal de contexto, quando o usuário respondeu ambiente ou região */}
        {(result.environmentMatch !== null || result.regionMatch !== null) && (
          <ul className="mt-4 space-y-2.5">
            {result.regionMatch !== null && (
              <li className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4">
                <span className="text-xl">🗺️</span>
                <p className="text-[13px] leading-relaxed text-text-2">
                  {result.regionMatch ? (
                    <>
                      É de <strong className="text-text">{partnerRegion}</strong>, a
                      região que você escolheu.
                    </>
                  ) : (
                    <>
                      Você escolheu {partnerRegion}, mas a compatibilidade puxou para{' '}
                      <strong className="text-text">
                        {regionName(pokemon.generation)}
                      </strong>
                      .
                    </>
                  )}
                </p>
              </li>
            )}

            {result.environmentMatch !== null && (
              <li className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4">
                <span className="text-xl">
                  {ENVIRONMENTS.find((e) => e.id === partnerEnvironment)?.icon}
                </span>
                <p className="text-[13px] leading-relaxed text-text-2">
                  Vive em{' '}
                  <strong className="text-text">
                    {ENVIRONMENT_LABEL[partnerEnvironment].toLowerCase()}
                  </strong>
                  , e o ambiente bate {Math.round(result.environmentMatch)}% com o que
                  você escolheu.
                </p>
              </li>
            )}
          </ul>
        )}

        <ul className="mt-4 space-y-2.5">
          {reasons.map((entry) => {
            const meta = TRAIT_BY_ID[entry.trait]
            const side = entry.user >= 50 ? meta.high : meta.low

            return (
              <li
                key={entry.trait}
                className="rounded-2xl border border-line bg-surface p-4"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span
                    className="text-sm font-semibold"
                    style={{ color: meta.accent }}
                  >
                    {meta.label}
                  </span>
                  <span className="text-xs tabular-nums text-text-3">
                    você {Math.round(entry.user)} · ele {Math.round(entry.pokemon)}
                  </span>
                </div>
                <p className="mt-1.5 text-[13px] leading-relaxed text-text-2">
                  {side} — {meta.description.toLowerCase().replace(/\.$/, '')}. Seu
                  nível está {levelLabel(entry.user)}, e o de{' '}
                  {displayName(pokemon.name)} também.
                </p>
              </li>
            )
          })}
        </ul>
      </section>

      {/* ---------------------------------------------------------- radar */}
      <section className="mt-8 px-5">
        <h2 className="text-lg font-bold">Vocês dois, lado a lado</h2>
        <p className="mt-1 text-sm text-text-2">
          Os seis eixos em escala 0–100, comparados com todas as espécies da Pokédex.
        </p>
        <div className="mt-4 rounded-3xl border border-line bg-surface p-4">
          <TraitRadar
            series={[
              {
                label: 'Você',
                color: 'var(--color-series-user)',
                vector: result.userTraits,
              },
              {
                label: displayName(pokemon.name),
                color: 'var(--color-series-partner)',
                vector: pokemon.traits,
              },
            ]}
          />
        </div>
      </section>

      {/* ---------------------------------------------------------- stats */}
      <section className="mt-8 px-5">
        <h2 className="text-lg font-bold">Base stats</h2>
        <div className="mt-4 rounded-3xl border border-line bg-surface p-5">
          <StatBars stats={pokemon.stats} color={accent} />
        </div>
      </section>

      {pokemon.flavor && (
        <section className="mt-8 px-5">
          <h2 className="text-lg font-bold">Da Pokédex</h2>
          <blockquote className="mt-3 rounded-3xl border border-line bg-surface p-5 text-[13px] italic leading-relaxed text-text-2">
            “{pokemon.flavor}”
            <footer className="mt-2 text-[11px] not-italic text-text-3">
              PokéAPI · texto original em inglês
            </footer>
          </blockquote>
        </section>
      )}

      {/* ------------------------------------------------------- vice-campeões */}
      {result.runnersUp.length > 0 && (
        <section className="mt-8">
          <div className="px-5">
            <h2 className="text-lg font-bold">Outros que combinaram</h2>
            <p className="mt-1 text-sm text-text-2">
              Também ficaram entre os 60 mais próximos do seu perfil. Um ou outro pode
              até pontuar mais alto — normalmente é alguém mais raro ou já evoluído, e o
              parceiro inicial dá preferência a quem ainda tem estrada pela frente.
            </p>
          </div>

          <div className="no-scrollbar mt-4 flex gap-3 overflow-x-auto px-5 pb-2">
            {result.runnersUp.map(({ pokemon: other, affinity }) => (
              <Link
                key={other.id}
                href={`/pokedex/${other.name}`}
                className="w-32 shrink-0 rounded-2xl border border-line bg-surface p-3 text-center transition active:scale-95"
              >
                <img
                  src={other.sprite}
                  alt={displayName(other.name)}
                  loading="lazy"
                  className="mx-auto size-20 object-contain"
                />
                <p className="truncate text-xs font-semibold">
                  {displayName(other.name)}
                </p>
                <p className="mt-0.5 text-[11px] tabular-nums text-text-3">
                  {affinity}% afinidade
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mt-10 space-y-3 px-5">
        <Link
          href={`/pokedex/${pokemon.name}`}
          className="block w-full rounded-2xl bg-accent px-8 py-4 text-center font-bold text-accent-ink transition active:scale-95"
        >
          Ver {displayName(pokemon.name)} na Pokédex
        </Link>
        <Link
          href="/"
          className="block w-full rounded-2xl border border-line px-8 py-4 text-center font-semibold text-text-2 transition active:scale-95"
        >
          Ir para o início
        </Link>
      </section>
    </main>
  )
}

/** Número-herói: a afinidade é uma medida só, então não vira gráfico. */
function AffinityRing({ value, color }: { value: number; color: string }) {
  const radius = 34
  const circumference = 2 * Math.PI * radius

  return (
    <div className="relative grid size-24 shrink-0 place-items-center">
      <svg viewBox="0 0 80 80" className="absolute size-24 -rotate-90" aria-hidden>
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke="var(--color-surface-2)"
          strokeWidth="7"
        />
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - value / 100)}
        />
      </svg>
      <span className="relative text-xl font-bold tabular-nums">
        {Math.round(value)}%
      </span>
    </div>
  )
}
