/**
 * Calibração do vetor do usuário.
 *
 * O problema: os Pokémon estão distribuídos uniformemente em 0..100 por eixo
 * (traits.ts normaliza por percentil), mas a soma dos pesos das respostas é
 * uma soma de variáveis independentes — ou seja, tende a uma curva de sino em
 * volta do meio. Se jogássemos essa soma direto numa régua linear, quase todo
 * usuário cairia perto de 50 em todos os eixos e o matching desabaria num
 * punhado de Pokémon centrais.
 *
 * A correção: como os pesos são inteiros e o suporte é pequeno, dá para
 * convoluir as perguntas e obter a distribuição EXATA da pontuação de cada
 * eixo sob resposta aleatória. O percentil do usuário nessa distribuição é
 * uniforme por construção — a mesma escala do pool.
 */
import { QUIZ } from './quiz'
import { TRAIT_IDS, emptyVector, type TraitId, type TraitVector } from './types'
import type { Answers } from './quiz'

/** PMF sobre inteiros: probs[i] é a probabilidade da soma valer min + i. */
type Distribution = { min: number; probs: number[] }

/** Convolui as perguntas para obter a distribuição exata de um eixo. */
function traitDistribution(trait: TraitId): Distribution {
  let dist: Distribution = { min: 0, probs: [1] }

  for (const question of QUIZ) {
    const values = question.options.map((o) => o.weights[trait] ?? 0)
    const optionProbability = 1 / values.length
    const valueMin = Math.min(...values)
    const valueMax = Math.max(...values)

    const nextMin = dist.min + valueMin
    const next = new Array<number>(dist.probs.length + (valueMax - valueMin)).fill(0)

    for (let i = 0; i < dist.probs.length; i++) {
      const probability = dist.probs[i]
      if (probability === 0) continue
      for (const value of values) {
        next[dist.min + i + value - nextMin] += probability * optionProbability
      }
    }

    dist = { min: nextMin, probs: next }
  }

  return dist
}

const DISTRIBUTIONS: Record<TraitId, Distribution> = Object.fromEntries(
  TRAIT_IDS.map((trait) => [trait, traitDistribution(trait)]),
) as Record<TraitId, Distribution>

/** Faixa alcançável de pontuação crua por eixo — usado nos testes. */
export const TRAIT_RANGE: Record<TraitId, { min: number; max: number }> =
  Object.fromEntries(
    TRAIT_IDS.map((trait) => [
      trait,
      {
        min: DISTRIBUTIONS[trait].min,
        max: DISTRIBUTIONS[trait].min + DISTRIBUTIONS[trait].probs.length - 1,
      },
    ]),
  ) as Record<TraitId, { min: number; max: number }>

/**
 * Percentil (0..100) de uma pontuação crua na distribuição do eixo.
 * Usa a regra do ponto médio para não enviesar quem cai exatamente num degrau.
 */
export function percentileOfScore(trait: TraitId, score: number): number {
  const dist = DISTRIBUTIONS[trait]
  const index = score - dist.min

  if (index < 0) return 0
  if (index >= dist.probs.length) return 100

  let below = 0
  for (let i = 0; i < index; i++) below += dist.probs[i]

  return (below + 0.5 * dist.probs[index]) * 100
}

/** Soma crua dos pesos das respostas, por eixo. */
export function rawScores(answers: Answers): TraitVector {
  const scores = emptyVector()

  for (const question of QUIZ) {
    const chosen = question.options.find((o) => o.id === answers[question.id])
    if (!chosen) continue
    for (const [trait, weight] of Object.entries(chosen.weights)) {
      scores[trait as TraitId] += weight
    }
  }

  return scores
}

/** Vetor de personalidade do usuário, calibrado em 0..100 por eixo. */
export function userTraitVector(answers: Answers): TraitVector {
  const raw = rawScores(answers)
  const calibrated = emptyVector()

  for (const trait of TRAIT_IDS) {
    calibrated[trait] = Math.round(percentileOfScore(trait, raw[trait]) * 10) / 10
  }

  return calibrated
}
