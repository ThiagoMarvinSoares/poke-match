/**
 * O motor de match.
 *
 * Duas etapas, propositalmente separadas:
 *
 *   1. AFINIDADE — puramente determinística e sem sorteio. Compara o vetor do
 *      usuário com o de cada Pokémon por distância euclidiana ponderada, onde
 *      os eixos em que o usuário é mais extremo pesam mais. É isso que garante
 *      que o resultado é "baseado na personalidade" e não decoração.
 *
 *   2. SORTEIO — entre os melhores candidatos, um sorteio com semente fixa nas
 *      respostas. Existe por dois motivos: dar variedade (sem ele, milhares de
 *      usuários com perfis parecidos receberiam o mesmo punhado de Pokémon) e
 *      permitir que raridade e "cara de inicial" entrem como probabilidade, que
 *      foi o pedido — lendário pode sair, mas quase nunca.
 *
 * Como a semente vem das respostas, a etapa 2 continua sendo uma função pura:
 * mesmas respostas, mesmo Pokémon, sempre.
 */
import { userTraitVector } from './calibrate'
import { environmentMatch, type EnvironmentVector } from './environment'
import { userEnvironment } from './quiz'
import { seededRandom } from './rng'
import { TRAIT_IDS, type ScoredPokemon, type TraitId, type TraitVector } from './types'
import type { Answers } from './quiz'

/** Quantos dos melhores candidatos entram no sorteio. */
export const CANDIDATE_POOL = 60

/**
 * Temperatura do softmax sobre a afinidade. Mais baixo = mais preso ao topo,
 * mais alto = mais variedade.
 *
 * Ficou em 3.5 até medirmos o estrago: com o campo de 60 candidatos, a
 * temperatura alta achatava tanto a afinidade que os pesos de raridade
 * passavam por cima dela. O escolhido não era o de maior afinidade em 87% dos
 * casos, e 24% dos perfis recebiam um parceiro 8+ pontos abaixo de um
 * candidato visível na própria tela — o que fazia o app parecer quebrado.
 *
 * Baixar para 1.4 devolve o comando à afinidade (gap mediano 5.0 → 0.5,
 * correlação 0.84 → 0.91). É esse softmax agudo que depois permitiu subir os
 * pesos de RARITY_WEIGHT sem perder o comando da afinidade — ver a tabela lá
 * para o raciocínio e os números.
 */
export const TEMPERATURE = 1.4

export type TraitBreakdown = {
  trait: TraitId
  user: number
  pokemon: number
  /** 0..100 — quão perto os dois estão neste eixo. */
  alignment: number
}

/** Quanto a personalidade e o contexto pesam na compatibilidade final. */
export const PERSONALITY_WEIGHT = 0.7
export const CONTEXT_WEIGHT = 0.3

export type MatchResult = {
  pokemon: ScoredPokemon
  /** 0..100 — a compatibilidade final, que é o número mostrado na tela. */
  affinity: number
  /** 0..100 — só os seis eixos de personalidade. */
  personality: number
  /** 0..100 — ambiente + região. `null` quando nada foi informado. */
  context: number | null
  /** 0..100 — aderência entre o ambiente preferido e onde a espécie vive. */
  environmentMatch: number | null
  /** A espécie é da região que o usuário escolheu? */
  regionMatch: boolean | null
  userTraits: TraitVector
  userEnvironment: EnvironmentVector | null
  breakdown: TraitBreakdown[]
  /** Outros que quase levaram, pela mesma compatibilidade. */
  runnersUp: { pokemon: ScoredPokemon; affinity: number }[]
  seed: string
}

/**
 * Peso de cada eixo na comparação. Quem é 95 em coragem tem a coragem
 * pesando o dobro de quem é 50 — traço extremo é traço que define.
 */
function traitSalience(userValue: number): number {
  return 1 + Math.abs(userValue - 50) / 50
}

/** Afinidade 0..100 entre dois vetores de personalidade. */
export function affinityBetween(user: TraitVector, pokemon: TraitVector): number {
  let weightedSquares = 0
  let totalWeight = 0

  for (const trait of TRAIT_IDS) {
    const weight = traitSalience(user[trait])
    const delta = user[trait] - pokemon[trait]
    weightedSquares += weight * delta * delta
    totalWeight += weight
  }

  const distance = Math.sqrt(weightedSquares / totalWeight)
  return Math.round((100 - distance) * 10) / 10
}

/** Detalha eixo a eixo o quanto usuário e Pokémon se aproximam. */
export function breakdownOf(
  user: TraitVector,
  pokemon: TraitVector,
): TraitBreakdown[] {
  return TRAIT_IDS.map((trait) => ({
    trait,
    user: user[trait],
    pokemon: pokemon[trait],
    alignment: Math.round((100 - Math.abs(user[trait] - pokemon[trait])) * 10) / 10,
  }))
}

/** Semente estável a partir das respostas (ordem das chaves não importa). */
export function seedFrom(
  answers: Answers,
  name?: string,
  region?: number | null,
): string {
  const serialized = Object.keys(answers)
    .sort()
    .map((key) => `${key}:${answers[key]}`)
    .join('|')

  return `${(name ?? '').trim().toLowerCase()}#${region ?? 'any'}#${serialized}`
}

/**
 * Índices dos `k` melhores, já ordenados do melhor para o pior.
 *
 * Um sort completo do pool custa ~10k comparações por match, o que inviabiliza
 * o Monte Carlo de dezenas de milhares de perfis na suíte de validação. Um heap
 * mínimo de tamanho k derruba isso para ~6k operações sem alocar objeto nenhum.
 *
 * Ordenação: maior afinidade primeiro; empate resolve pelo menor id, para o
 * resultado não depender da ordem em que o pool foi montado.
 */
function topKIndices(
  affinities: number[],
  ids: number[],
  k: number,
): number[] {
  const limit = Math.min(k, affinities.length)
  const heap: number[] = []

  /** `a` fica atrás de `b` no ranking? */
  const worse = (a: number, b: number) =>
    affinities[a] < affinities[b] ||
    (affinities[a] === affinities[b] && ids[a] > ids[b])

  const siftUp = (from: number) => {
    let i = from
    while (i > 0) {
      const parent = (i - 1) >> 1
      if (!worse(heap[i], heap[parent])) break
      ;[heap[i], heap[parent]] = [heap[parent], heap[i]]
      i = parent
    }
  }

  const siftDown = () => {
    let i = 0
    for (;;) {
      const left = 2 * i + 1
      const right = left + 1
      let smallest = i
      if (left < heap.length && worse(heap[left], heap[smallest])) smallest = left
      if (right < heap.length && worse(heap[right], heap[smallest])) smallest = right
      if (smallest === i) break
      ;[heap[i], heap[smallest]] = [heap[smallest], heap[i]]
      i = smallest
    }
  }

  for (let i = 0; i < affinities.length; i++) {
    if (heap.length < limit) {
      heap.push(i)
      siftUp(heap.length - 1)
    } else if (worse(heap[0], i)) {
      // o pior do topo perdeu o lugar
      heap[0] = i
      siftDown()
    }
  }

  return heap.sort((a, b) => (worse(a, b) ? 1 : -1))
}

/** Sorteio proporcional aos pesos, consumindo um único número do gerador. */
function weightedPick<T>(items: T[], weights: number[], random: () => number): number {
  const total = weights.reduce((a, b) => a + b, 0)
  if (total <= 0) return 0

  let target = random() * total
  for (let i = 0; i < items.length; i++) {
    target -= weights[i]
    if (target <= 0) return i
  }
  return items.length - 1
}

export type MatchOptions = {
  name?: string
  /** Geração da região preferida (1 = Kanto). `null` = tanto faz. */
  region?: number | null
  /** Permite testar o motor sem o efeito da raridade. */
  applyRarity?: boolean
}

/**
 * O segundo canal do match: onde a espécie vive e de onde ela vem.
 *
 * Região que não bate recebe 20 em vez de 0 para que a preferência empurre
 * forte sem virar filtro — quem escolhe Kanto deve receber um Pokémon de Kanto
 * quase sempre, não obrigatoriamente.
 */
export function contextScoreOf(
  pokemon: ScoredPokemon,
  preference: EnvironmentVector | null,
  region: number | null | undefined,
): { total: number; environment: number; region: boolean | null } {
  const environment = preference
    ? environmentMatch(preference, pokemon.environment)
    : 50
  const matchesRegion = region == null ? null : pokemon.generation === region
  const regionScore = matchesRegion === null ? 50 : matchesRegion ? 100 : 20

  return {
    total: 0.6 * environment + 0.4 * regionScore,
    environment,
    region: matchesRegion,
  }
}

/**
 * Encontra o Pokémon inicial para um conjunto de respostas.
 *
 * `pool` deve vir de buildScoredPool() — o cálculo depende dos percentis do
 * conjunto inteiro, então não dá para pontuar um Pokémon isolado.
 */
export function match(
  pool: ScoredPokemon[],
  answers: Answers,
  options: MatchOptions = {},
): MatchResult {
  const { name, region = null, applyRarity = true } = options
  const userTraits = userTraitVector(answers)
  const preference = userEnvironment(answers)

  // sem preferência de ambiente nem de região, o contexto não entra e a
  // compatibilidade continua sendo só a personalidade
  const hasContext = preference !== null || region != null

  const personalities = pool.map((pokemon) =>
    affinityBetween(userTraits, pokemon.traits),
  )
  const contexts = pool.map((pokemon) => contextScoreOf(pokemon, preference, region))

  const affinities = pool.map((pokemon, i) =>
    hasContext
      ? Math.round(
          (PERSONALITY_WEIGHT * personalities[i] + CONTEXT_WEIGHT * contexts[i].total) *
            10,
        ) / 10
      : personalities[i],
  )
  const ids = pool.map((pokemon) => pokemon.id)

  const ranked = topKIndices(affinities, ids, CANDIDATE_POOL)
  const candidates = ranked.map((index) => ({
    pokemon: pool[index],
    affinity: affinities[index],
    personality: personalities[index],
    context: contexts[index],
  }))
  const bestAffinity = candidates[0].affinity

  const weights = candidates.map(({ pokemon, affinity }) => {
    // softmax sobre a afinidade: o topo domina, mas não monopoliza
    const affinityWeight = Math.exp((affinity - bestAffinity) / TEMPERATURE)
    if (!applyRarity) return affinityWeight
    return affinityWeight * pokemon.rarityWeight * pokemon.starterFit
  })

  const seed = seedFrom(answers, name, region)
  const chosenIndex = weightedPick(candidates, weights, seededRandom(seed))
  const chosen = candidates[chosenIndex]

  return {
    pokemon: chosen.pokemon,
    affinity: chosen.affinity,
    personality: chosen.personality,
    context: hasContext ? Math.round(chosen.context.total * 10) / 10 : null,
    environmentMatch: preference ? chosen.context.environment : null,
    regionMatch: chosen.context.region,
    userTraits,
    userEnvironment: preference,
    breakdown: breakdownOf(userTraits, chosen.pokemon.traits),
    runnersUp: candidates
      .filter((_, i) => i !== chosenIndex)
      .slice(0, 4)
      .map(({ pokemon, affinity }) => ({ pokemon, affinity })),
    seed,
  }
}
