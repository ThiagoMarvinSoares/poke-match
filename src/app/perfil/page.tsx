'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'

import { DexBackdrop } from '@/components/DexBackdrop'
import { TraitRadar } from '@/components/TraitRadar'
import { archetypeOf, displayName, levelLabel } from '@/lib/match/narrative'
import { TRAITS } from '@/lib/match/types'
import { clearPartner, usePartner } from '@/lib/storage'

export default function ProfilePage() {
  const router = useRouter()
  const partner = usePartner()

  if (!partner) {
    return (
      <main className="app-shell relative isolate flex min-h-dvh flex-col items-center justify-center px-6 pb-24 text-center">
        <DexBackdrop veil />

        <h1 className="text-2xl font-bold">Você ainda não tem perfil</h1>
        <p className="mt-2 max-w-xs text-sm text-text-2">
          Responda as trinta perguntas para descobrir seus seis eixos e o Pokémon que
          combina com eles.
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
  const archetype = archetypeOf(result.userTraits)

  function retake() {
    clearPartner()
    router.push('/quiz')
  }

  return (
    <main className="app-shell relative isolate min-h-dvh px-5 pb-28 pt-10">
      <DexBackdrop veil />

      <h1 className="text-2xl font-bold">
        {partner.name ? partner.name : 'Seu perfil'}
      </h1>
      <p className="mt-1 text-sm text-text-2">
        Parceiro desde{' '}
        {new Date(partner.since).toLocaleDateString('pt-BR', {
          day: '2-digit',
          month: 'long',
          year: 'numeric',
        })}
      </p>

      <section className="mt-5 rounded-3xl border border-line bg-surface p-5">
        <p className="text-[11px] uppercase tracking-wide text-text-3">Arquétipo</p>
        <h2 className="mt-1 text-xl font-bold">{archetype.title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-text-2">{archetype.tagline}</p>
      </section>

      <section className="mt-6">
        <h2 className="text-lg font-bold">Seus seis eixos</h2>
        <div className="mt-4 rounded-3xl border border-line bg-surface p-4">
          <TraitRadar
            series={[
              {
                label: 'Você',
                color: 'var(--color-series-user)',
                vector: result.userTraits,
              },
            ]}
            ariaLabel="Radar da sua personalidade nos seis eixos"
          />
        </div>

        <ul className="mt-4 space-y-2.5">
          {TRAITS.map((trait) => {
            const value = result.userTraits[trait.id]

            return (
              <li
                key={trait.id}
                className="rounded-2xl border border-line bg-surface p-4"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-semibold" style={{ color: trait.accent }}>
                    {trait.label}
                  </span>
                  <span className="text-sm tabular-nums text-text-2">
                    {Math.round(value)} · {levelLabel(value)}
                  </span>
                </div>

                <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-surface-2">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${value}%`, background: trait.accent }}
                  />
                </div>

                <div className="mt-2 flex justify-between text-[11px] text-text-3">
                  <span>{trait.low}</span>
                  <span>{trait.high}</span>
                </div>

                <p className="mt-2 text-[13px] leading-relaxed text-text-2">
                  {trait.description}
                </p>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-bold">Como o match foi calculado</h2>
        <ol className="mt-4 space-y-3">
          {[
            'Suas trinta respostas viram uma pontuação por eixo — cinco leituras independentes de cada um —, calibrada para que o seu resultado ocupe a escala 0–100 inteira e não fique amontoado no meio.',
            'Cada uma das 1.025 espécies é projetada nos mesmos seis eixos a partir de base stats, tipos, felicidade base, habitat, ritmo de crescimento e estágio evolutivo.',
            'A afinidade é a distância entre os dois vetores, com peso maior nos eixos em que você é mais marcante.',
            'Entre os 60 mais próximos, um sorteio com semente nas suas respostas escolhe o parceiro — e é onde a raridade entra, deixando lendários pouquíssimo prováveis.',
          ].map((step, index) => (
            <li
              key={index}
              className="flex gap-3 rounded-2xl border border-line bg-surface p-4"
            >
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-surface-2 text-xs font-bold text-accent">
                {index + 1}
              </span>
              <p className="text-[13px] leading-relaxed text-text-2">{step}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-8 space-y-3">
        <Link
          href="/resultado"
          className="block rounded-2xl border border-line bg-surface py-4 text-center font-semibold transition active:scale-95"
        >
          Rever {displayName(result.pokemon.name)}
        </Link>
        <button
          type="button"
          onClick={retake}
          className="w-full rounded-2xl border border-line py-4 text-center font-semibold text-text-3 transition active:scale-95"
        >
          Refazer o teste
        </button>
      </section>
    </main>
  )
}
