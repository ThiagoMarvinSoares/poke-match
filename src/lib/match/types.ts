/** Os seis eixos de personalidade usados tanto para o usuário quanto para o Pokémon. */
export const TRAIT_IDS = [
  'coragem',
  'disciplina',
  'energia',
  'intelecto',
  'afeto',
  'curiosidade',
] as const

export type TraitId = (typeof TRAIT_IDS)[number]

/** Vetor de personalidade. Após normalização, cada eixo vive em 0..100. */
export type TraitVector = Record<TraitId, number>

export type TraitMeta = {
  id: TraitId
  label: string
  /** Extremo baixo do eixo, usado nos textos da UI. */
  low: string
  /** Extremo alto do eixo. */
  high: string
  description: string
  accent: string
}

export const TRAITS: TraitMeta[] = [
  {
    id: 'coragem',
    label: 'Coragem',
    low: 'Cauteloso',
    high: 'Destemido',
    description: 'O quanto você avança de frente contra o que assusta.',
    accent: '#ef4444',
  },
  {
    id: 'disciplina',
    label: 'Disciplina',
    low: 'Espontâneo',
    high: 'Constante',
    description: 'Sua capacidade de aguentar firme e manter a rotina.',
    accent: '#3b82f6',
  },
  {
    id: 'energia',
    label: 'Energia',
    low: 'Tranquilo',
    high: 'Elétrico',
    description: 'O ritmo em que você prefere viver os seus dias.',
    accent: '#f59e0b',
  },
  {
    id: 'intelecto',
    label: 'Intelecto',
    low: 'Instintivo',
    high: 'Estrategista',
    description: 'O peso que análise e planejamento têm nas suas decisões.',
    accent: '#a855f7',
  },
  {
    id: 'afeto',
    label: 'Afeto',
    low: 'Reservado',
    high: 'Acolhedor',
    description: 'Quanto você se abre e cuida de quem está por perto.',
    accent: '#ec4899',
  },
  {
    id: 'curiosidade',
    label: 'Curiosidade',
    low: 'Raiz firme',
    high: 'Explorador',
    description: 'A atração que o desconhecido exerce sobre você.',
    accent: '#10b981',
  },
]

export const TRAIT_BY_ID = Object.fromEntries(
  TRAITS.map((t) => [t.id, t]),
) as Record<TraitId, TraitMeta>

/** Um Pokémon como gravado em src/data/pokemon-dataset.json. */
export type PokemonRecord = {
  id: number
  name: string
  types: string[]
  stats: { hp: number; atk: number; def: number; spa: number; spd: number; spe: number }
  bst: number
  height: number
  weight: number
  baseExp: number
  happiness: number
  captureRate: number
  hatchCounter: number
  growthRate: string
  habitat: string | null
  color: string
  shape: string | null
  isLegendary: boolean
  isMythical: boolean
  isBaby: boolean
  generation: number
  stage: number
  evolves: boolean
  eggGroups: string[]
  abilities: string[]
  genus: string
  flavor: string
  sprite: string
}

export type RarityTier =
  | 'comum'
  | 'incomum'
  | 'raro'
  | 'ultra-raro'
  | 'lendario'
  | 'mitico'

/** Um Pokémon já projetado no espaço de traços, pronto para o matching. */
export type ScoredPokemon = PokemonRecord & {
  traits: TraitVector
  /** Onde vive, no espaço de ambientes (ver environment.ts). */
  environment: import('./environment').EnvironmentVector
  rarity: RarityTier
  /** Multiplicador de sorteio: quão provável é receber este Pokémon. */
  rarityWeight: number
  /** Preferência por formas iniciais — é um companheiro que ainda vai crescer. */
  starterFit: number
}

export function emptyVector(): TraitVector {
  return {
    coragem: 0,
    disciplina: 0,
    energia: 0,
    intelecto: 0,
    afeto: 0,
    curiosidade: 0,
  }
}
