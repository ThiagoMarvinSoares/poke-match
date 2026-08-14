'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { Pokeball } from '@/components/Pokeball'
import { ALL_QUESTIONS, type Answers } from '@/lib/match/quiz'
import { REGIONS } from '@/lib/regions'
import { savePartner } from '@/lib/storage'
import type { MatchResult } from '@/lib/match/engine'

/** -2 é a tela do nome, -1 a da região, e daí em diante vêm as perguntas. */
const NAME_STEP = -2
const REGION_STEP = -1

export default function QuizPage() {
  const router = useRouter()
  const [step, setStep] = useState(NAME_STEP)
  const [name, setName] = useState('')
  const [region, setRegion] = useState<number | null>(null)
  const [answers, setAnswers] = useState<Answers>({})
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const question = step >= 0 ? ALL_QUESTIONS[step] : null
  const progress = step < 0 ? 0 : (step / ALL_QUESTIONS.length) * 100

  async function finish(finalAnswers: Answers) {
    setSubmitting(true)
    setError(null)

    try {
      const response = await fetch('/api/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: finalAnswers, name, region }),
      })

      if (!response.ok) throw new Error('Falha no cálculo')
      const result = (await response.json()) as MatchResult

      savePartner({
        name: name.trim(),
        answers: finalAnswers,
        region,
        result,
        since: new Date().toISOString(),
      })
      router.push('/resultado')
    } catch {
      setError('Não deu para calcular agora. Tenta de novo?')
      setSubmitting(false)
    }
  }

  function choose(optionId: string) {
    if (!question) return

    const next = { ...answers, [question.id]: optionId }
    setAnswers(next)

    if (step === ALL_QUESTIONS.length - 1) {
      void finish(next)
    } else {
      setStep(step + 1)
    }
  }

  if (submitting) return <Calculating />

  return (
    <main className="app-shell flex min-h-dvh flex-col px-5 pb-10 pt-6">
      <header className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => (step === NAME_STEP ? router.push('/') : setStep(step - 1))}
          aria-label="Voltar"
          className="grid size-9 shrink-0 place-items-center rounded-full border border-line text-text-2 transition active:scale-90"
        >
          <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden>
            <path
              d="M15 5l-7 7 7 7"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>

        <span className="w-12 shrink-0 text-right text-xs font-semibold tabular-nums text-text-3">
          {step < 0 ? '—' : `${step + 1}/${ALL_QUESTIONS.length}`}
        </span>
      </header>

      {question ? (
        // a key remonta o bloco a cada pergunta, o que reinicia a animação
        <div key={question.id} className="flex flex-1 flex-col justify-center py-8">
          <h1 className="animate-rise text-[26px] font-bold leading-snug">
            {question.prompt}
          </h1>

          <div className="mt-8 space-y-3">
            {question.options.map((option, index) => {
              const selected = answers[question.id] === option.id

              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => choose(option.id)}
                  style={{ animationDelay: `${80 + index * 60}ms` }}
                  className={`flex w-full animate-rise items-center gap-4 rounded-2xl border p-4 text-left transition active:scale-[0.98] ${
                    selected
                      ? 'border-accent bg-accent/10'
                      : 'border-line bg-surface hover:border-text-3'
                  }`}
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-surface-2 text-xl">
                    {option.icon}
                  </span>
                  <span className="text-[15px] font-medium leading-snug">
                    {option.label}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      ) : step === REGION_STEP ? (
        <div className="flex flex-1 flex-col justify-center py-8">
          <h1 className="animate-rise text-[28px] font-bold leading-snug">
            Em que região você
            <br />
            gostaria de viver?
          </h1>
          <p className="mt-3 animate-rise text-sm text-text-2 [animation-delay:80ms]">
            Escolher uma região aumenta bastante a chance do seu parceiro ser de lá.
          </p>

          <div className="mt-8 grid animate-rise grid-cols-3 gap-2.5 [animation-delay:160ms]">
            {REGIONS.map((option) => {
              const selected = region === option.gen
              return (
                <button
                  key={option.gen}
                  type="button"
                  onClick={() => setRegion(selected ? null : option.gen)}
                  aria-pressed={selected}
                  className={`rounded-2xl border px-2 py-3.5 text-sm font-semibold transition active:scale-95 ${
                    selected
                      ? 'border-accent bg-accent/10 text-text'
                      : 'border-line bg-surface text-text-2'
                  }`}
                >
                  {option.name}
                </button>
              )
            })}
          </div>

          <button
            type="button"
            onClick={() => setStep(0)}
            className="mt-6 w-full animate-rise rounded-2xl bg-accent px-8 py-4 font-bold text-accent-ink transition active:scale-95 [animation-delay:240ms]"
          >
            {region === null ? 'Tanto faz, seguir' : 'Continuar'}
          </button>
        </div>
      ) : (
        <div className="flex flex-1 flex-col justify-center py-8">
          <h1 className="animate-rise text-[28px] font-bold leading-snug">
            Antes de tudo:
            <br />
            como te chamam?
          </h1>
          <p className="mt-3 animate-rise text-sm text-text-2 [animation-delay:80ms]">
            Entre dois perfis idênticos, o nome é o que decide quem fica com qual
            parceiro.
          </p>

          <input
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) =>
              event.key === 'Enter' && name.trim() && setStep(REGION_STEP)
            }
            placeholder="Seu nome"
            maxLength={40}
            className="mt-8 w-full animate-rise rounded-2xl border border-line bg-surface px-5 py-4 text-lg outline-none transition placeholder:text-text-3 focus:border-accent [animation-delay:160ms]"
          />

          <button
            type="button"
            disabled={!name.trim()}
            onClick={() => setStep(REGION_STEP)}
            className="mt-4 w-full animate-rise rounded-2xl bg-accent px-8 py-4 font-bold text-accent-ink transition active:scale-95 disabled:opacity-30 [animation-delay:240ms]"
          >
            Começar
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="pb-4 text-center text-sm text-red-400">
          {error}
        </p>
      )}
    </main>
  )
}

function Calculating() {
  return (
    <main className="app-shell flex min-h-dvh flex-col items-center justify-center gap-8 px-6">
      <div className="relative">
        <div className="absolute -inset-12 rounded-full bg-accent/10 blur-3xl" />
        <Pokeball className="relative size-28 animate-[shake_1.1s_ease-in-out_infinite]" />
      </div>
      <div className="text-center">
        <p className="text-lg font-semibold">Procurando na Pokédex...</p>
        <p className="mt-1 text-sm text-text-3">
          Comparando seu perfil com 1.025 espécies
        </p>
      </div>
    </main>
  )
}
