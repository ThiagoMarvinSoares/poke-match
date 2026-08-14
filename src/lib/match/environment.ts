/**
 * Onde cada Pokémon vive — o segundo canal do match, ao lado da personalidade.
 *
 * O problema: `habitat` da PokéAPI só existe até a geração 3. **62% das
 * espécies vêm com `habitat: null`**, e as gerações 4 a 9 são 100% nulas.
 * Filtrar por ambiente usando só esse campo entregaria exclusivamente Pokémon
 * antigos.
 *
 * A saída é derivar o ambiente dos **tipos**, que existem para todas as
 * espécies, e usar o habitat real como reforço quando ele existe. A derivação
 * não é palpite solto: ela é medida contra as 386 espécies que têm habitat
 * declarado (ver `habitatAgreement()` e o teste correspondente).
 */
import type { PokemonRecord } from './types'

export const ENVIRONMENT_IDS = [
  'campo',
  'floresta',
  'montanha',
  'caverna',
  'mar',
  'cidade',
  'ceu',
] as const

export type EnvironmentId = (typeof ENVIRONMENT_IDS)[number]

export type EnvironmentVector = Record<EnvironmentId, number>

export const ENVIRONMENTS: { id: EnvironmentId; label: string; icon: string }[] = [
  { id: 'campo', label: 'Campo aberto', icon: '🌾' },
  { id: 'floresta', label: 'Floresta', icon: '🌳' },
  { id: 'montanha', label: 'Montanha', icon: '🏔️' },
  { id: 'caverna', label: 'Caverna', icon: '🕳️' },
  { id: 'mar', label: 'Mar', icon: '🌊' },
  { id: 'cidade', label: 'Cidade', icon: '🏙️' },
  { id: 'ceu', label: 'Céu', icon: '☁️' },
]

export const ENVIRONMENT_LABEL = Object.fromEntries(
  ENVIRONMENTS.map((e) => [e.id, e.label]),
) as Record<EnvironmentId, string>

export function emptyEnvironment(): EnvironmentVector {
  return { campo: 0, floresta: 0, montanha: 0, caverna: 0, mar: 0, cidade: 0, ceu: 0 }
}

/** Habitat da PokéAPI → nosso ambiente. `rare` não é lugar, é escassez. */
const HABITAT_TO_ENVIRONMENT: Record<string, EnvironmentId> = {
  grassland: 'campo',
  forest: 'floresta',
  mountain: 'montanha',
  'rough-terrain': 'montanha',
  cave: 'caverna',
  sea: 'mar',
  'waters-edge': 'mar',
  urban: 'cidade',
}

/** Onde cada tipo costuma viver, em 0..1 por ambiente. */
const TYPE_ENVIRONMENT: Record<string, Partial<EnvironmentVector>> = {
  normal: { campo: 0.6, cidade: 0.45, floresta: 0.25 },
  fire: { montanha: 0.65, caverna: 0.35, campo: 0.2 },
  water: { mar: 0.95, campo: 0.1 },
  electric: { cidade: 0.55, campo: 0.4, ceu: 0.2 },
  grass: { floresta: 0.85, campo: 0.55 },
  ice: { montanha: 0.75, mar: 0.3, caverna: 0.2 },
  fighting: { montanha: 0.5, cidade: 0.45, floresta: 0.2 },
  poison: { caverna: 0.5, cidade: 0.45, floresta: 0.3 },
  ground: { caverna: 0.6, montanha: 0.55, campo: 0.35 },
  flying: { ceu: 0.95, montanha: 0.35, floresta: 0.2 },
  psychic: { cidade: 0.55, caverna: 0.2, campo: 0.2 },
  bug: { floresta: 0.9, campo: 0.4 },
  rock: { montanha: 0.8, caverna: 0.6 },
  ghost: { caverna: 0.5, cidade: 0.45 },
  dragon: { montanha: 0.6, ceu: 0.5, caverna: 0.2 },
  dark: { cidade: 0.5, caverna: 0.45, floresta: 0.2 },
  steel: { caverna: 0.5, cidade: 0.45, montanha: 0.35 },
  fairy: { floresta: 0.55, campo: 0.45, cidade: 0.2 },
}

function normalize(vector: EnvironmentVector): EnvironmentVector {
  const total = Math.hypot(...ENVIRONMENT_IDS.map((id) => vector[id]))
  if (total === 0) return vector

  const result = emptyEnvironment()
  for (const id of ENVIRONMENT_IDS) result[id] = vector[id] / total
  return result
}

/** Ambiente inferido só a partir dos tipos — vale para as 1.025 espécies. */
export function environmentFromTypes(types: string[]): EnvironmentVector {
  const vector = emptyEnvironment()
  const weights = types.length === 2 ? [0.62, 0.38] : [1]

  types.forEach((type, index) => {
    const contribution = TYPE_ENVIRONMENT[type]
    if (!contribution) return
    for (const [environment, value] of Object.entries(contribution)) {
      vector[environment as EnvironmentId] += value * weights[index]
    }
  })

  return normalize(vector)
}

/**
 * Ambiente final de um Pokémon.
 *
 * Quando a espécie tem habitat declarado ele domina, mas os tipos continuam
 * entrando com 35% — é o que faz um Charizard (habitat `mountain`) ainda
 * pontuar no céu, que é onde ele de fato está.
 */
export function environmentOf(pokemon: PokemonRecord): EnvironmentVector {
  const fromTypes = environmentFromTypes(pokemon.types)
  const declared = pokemon.habitat ? HABITAT_TO_ENVIRONMENT[pokemon.habitat] : undefined

  if (!declared) return fromTypes

  const blended = emptyEnvironment()
  for (const id of ENVIRONMENT_IDS) {
    blended[id] = 0.35 * fromTypes[id] + (id === declared ? 0.65 : 0)
  }

  return normalize(blended)
}

/** Ambiente de maior peso — o rótulo que a UI mostra. */
export function dominantEnvironment(vector: EnvironmentVector): EnvironmentId {
  return ENVIRONMENT_IDS.reduce((best, id) => (vector[id] > vector[best] ? id : best))
}

/** Similaridade 0..100 entre a preferência do usuário e o ambiente da espécie. */
export function environmentMatch(
  preference: EnvironmentVector,
  pokemon: EnvironmentVector,
): number {
  const normalizedPreference = normalize({ ...preference })
  let dot = 0
  for (const id of ENVIRONMENT_IDS) dot += normalizedPreference[id] * pokemon[id]

  // ambos são unitários, então o produto interno já vive em 0..1
  return Math.round(Math.min(1, Math.max(0, dot)) * 1000) / 10
}

/**
 * Mede a derivação por tipos contra o habitat declarado.
 *
 * Só faz sentido nas 386 espécies das gerações 1-3; é a única evidência
 * disponível de que o ambiente inferido para as outras 639 não é invenção.
 */
export function habitatAgreement(pool: PokemonRecord[]) {
  const withHabitat = pool.filter(
    (p) => p.habitat && HABITAT_TO_ENVIRONMENT[p.habitat] !== undefined,
  )

  let top1 = 0
  let top2 = 0

  for (const pokemon of withHabitat) {
    const truth = HABITAT_TO_ENVIRONMENT[pokemon.habitat!]
    const derived = environmentFromTypes(pokemon.types)
    const ranked = [...ENVIRONMENT_IDS].sort((a, b) => derived[b] - derived[a])

    if (ranked[0] === truth) top1++
    if (ranked[0] === truth || ranked[1] === truth) top2++
  }

  // classe majoritária: o chute burro de sempre responder o habitat mais comum
  const counts = new Map<EnvironmentId, number>()
  for (const pokemon of withHabitat) {
    const truth = HABITAT_TO_ENVIRONMENT[pokemon.habitat!]
    counts.set(truth, (counts.get(truth) ?? 0) + 1)
  }
  const majority = Math.max(...counts.values()) / withHabitat.length

  return {
    total: withHabitat.length,
    top1: top1 / withHabitat.length,
    top2: top2 / withHabitat.length,
    majorityBaseline: majority,
  }
}
