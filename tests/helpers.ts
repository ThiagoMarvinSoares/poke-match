/** Ferramentas compartilhadas entre a suíte de testes e o relatório de validação. */
import { match, type MatchResult } from '@/lib/match/engine'
import { getPool } from '@/lib/match/pool'
import { PREFERENCES, QUIZ, type Answers } from '@/lib/match/quiz'
import { seededRandom } from '@/lib/match/rng'
import { TRAIT_IDS, type ScoredPokemon, type TraitId } from '@/lib/match/types'

export const POOL: ScoredPokemon[] = getPool()

/** Um conjunto de respostas aleatório, mas reproduzível pela semente. */
export function randomAnswers(random: () => number): Answers {
  const answers: Answers = {}
  for (const question of QUIZ) {
    const index = Math.floor(random() * question.options.length)
    answers[question.id] = question.options[index].id
  }
  return answers
}

/**
 * Perfil extremo: em cada pergunta escolhe a alternativa que mais empurra
 * (ou mais puxa) um eixo. Serve para checar validade de face — quem responde
 * tudo "corajoso" precisa receber um Pokémon corajoso.
 */
export function personaFor(trait: TraitId, direction: 1 | -1 = 1): Answers {
  const answers: Answers = {}

  for (const question of QUIZ) {
    let best = question.options[0]
    let bestWeight = (best.weights[trait] ?? 0) * direction

    for (const option of question.options) {
      const weight = (option.weights[trait] ?? 0) * direction
      if (weight > bestWeight) {
        best = option
        bestWeight = weight
      }
    }

    answers[question.id] = best.id
  }

  return answers
}

/**
 * Respostas incluindo as preferências de ambiente — liga o canal de contexto.
 * `randomAnswers` de propósito NÃO as inclui, para que a validação de
 * personalidade continue medindo personalidade pura.
 */
export function randomFullAnswers(random: () => number): Answers {
  const answers = randomAnswers(random)
  for (const question of PREFERENCES) {
    const index = Math.floor(random() * question.options.length)
    answers[question.id] = question.options[index].id
  }
  return answers
}

/** Monte Carlo com o canal de contexto ligado. */
export function monteCarloWithContext(
  count: number,
  seed = 'contexto',
  region: number | null = null,
): Sample[] {
  const random = seededRandom(seed)
  const samples: Sample[] = []

  for (let i = 0; i < count; i++) {
    const answers = randomFullAnswers(random)
    samples.push({ answers, result: match(POOL, answers, { region }) })
  }

  return samples
}

export type Sample = { answers: Answers; result: MatchResult }

/** Roda `count` matches com perfis aleatórios reproduzíveis. */
export function monteCarlo(count: number, seed = 'validacao'): Sample[] {
  const random = seededRandom(seed)
  const samples: Sample[] = []

  for (let i = 0; i < count; i++) {
    const answers = randomAnswers(random)
    samples.push({ answers, result: match(POOL, answers) })
  }

  return samples
}

export function pearson(xs: number[], ys: number[]): number {
  const n = xs.length
  const meanX = xs.reduce((a, b) => a + b, 0) / n
  const meanY = ys.reduce((a, b) => a + b, 0) / n

  let covariance = 0
  let varianceX = 0
  let varianceY = 0

  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX
    const dy = ys[i] - meanY
    covariance += dx * dy
    varianceX += dx * dx
    varianceY += dy * dy
  }

  if (varianceX === 0 || varianceY === 0) return 0
  return covariance / Math.sqrt(varianceX * varianceY)
}

/** Entropia de Shannon normalizada (0 = sempre o mesmo, 1 = perfeitamente espalhado). */
export function normalizedEntropy(counts: number[]): number {
  const total = counts.reduce((a, b) => a + b, 0)
  if (total === 0 || counts.length <= 1) return 0

  let entropy = 0
  for (const count of counts) {
    if (count === 0) continue
    const p = count / total
    entropy -= p * Math.log2(p)
  }

  return entropy / Math.log2(counts.length)
}

/** Distribuição do Pokémon resultante ao longo das amostras. */
export function speciesCounts(samples: Sample[]): Map<number, number> {
  const counts = new Map<number, number>()
  for (const { result } of samples) {
    counts.set(result.pokemon.id, (counts.get(result.pokemon.id) ?? 0) + 1)
  }
  return counts
}

/** Correlação, por eixo, entre o traço do usuário e o do Pokémon entregue. */
export function traitCorrelations(samples: Sample[]): Record<TraitId, number> {
  const correlations = {} as Record<TraitId, number>

  for (const trait of TRAIT_IDS) {
    correlations[trait] = pearson(
      samples.map((s) => s.result.userTraits[trait]),
      samples.map((s) => s.result.pokemon.traits[trait]),
    )
  }

  return correlations
}
