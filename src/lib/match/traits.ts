/**
 * Projeta cada Pokémon nos seis eixos de personalidade.
 *
 * A projeção mistura três fontes, todas derivadas de campos objetivos da
 * PokéAPI — nada aqui é opinião solta sobre um Pokémon específico:
 *
 *   1. STATS (45%)  — os seis base stats, convertidos em percentil dentro do
 *                     próprio pool. Ataque vira coragem, defesa vira disciplina,
 *                     velocidade vira energia, e assim por diante.
 *   2. TIPOS (35%)  — uma matriz 18×6 que traduz o "temperamento" de cada tipo.
 *                     É a parte editorial do modelo, e por isso é a que a suíte
 *                     de validação mais aperta.
 *   3. ESPÉCIE (20%)— base_happiness, growth_rate, hatch_counter, habitat,
 *                     estágio evolutivo e capture_rate.
 *
 * No fim cada eixo é normalizado por percentil sobre o pool inteiro, o que
 * garante distribuição uniforme em 0..100 por eixo — sem isso o matching
 * colapsaria na região densa do espaço.
 */
import { environmentOf } from './environment'
import {
  TRAIT_IDS,
  emptyVector,
  type PokemonRecord,
  type RarityTier,
  type ScoredPokemon,
  type TraitId,
  type TraitVector,
} from './types'

type Contribution = Partial<Record<TraitId, number>>

// ------------------------------------------------------------ matriz de tipos

/**
 * Temperamento de cada um dos 18 tipos, em -1..+1 por eixo.
 * Lido como: "o que ser deste tipo diz sobre o jeito de ser do Pokémon".
 */
export const TYPE_TRAITS: Record<string, Contribution> = {
  normal: { afeto: 0.45, curiosidade: 0.1, disciplina: 0.1 },
  fire: { coragem: 0.8, energia: 0.6, disciplina: -0.2, afeto: -0.1 },
  water: { disciplina: 0.4, intelecto: 0.3, afeto: 0.3, coragem: -0.1 },
  electric: { energia: 0.9, curiosidade: 0.4, disciplina: -0.3 },
  grass: { afeto: 0.6, disciplina: 0.5, energia: -0.3, coragem: -0.2 },
  ice: { intelecto: 0.4, disciplina: 0.4, afeto: -0.4, energia: -0.2 },
  fighting: { coragem: 0.9, disciplina: 0.6, intelecto: -0.3, energia: 0.3 },
  poison: { intelecto: 0.3, coragem: 0.2, afeto: -0.5, disciplina: 0.2 },
  ground: { disciplina: 0.7, coragem: 0.3, energia: -0.4, curiosidade: -0.1 },
  flying: { curiosidade: 0.8, energia: 0.6, disciplina: -0.3 },
  psychic: { intelecto: 0.9, curiosidade: 0.4, coragem: -0.2, energia: -0.1 },
  bug: { disciplina: 0.4, curiosidade: 0.4, energia: 0.3, coragem: -0.2 },
  rock: { disciplina: 0.8, coragem: 0.4, energia: -0.5, curiosidade: -0.3 },
  ghost: { intelecto: 0.5, curiosidade: 0.6, afeto: -0.4, coragem: -0.1 },
  dragon: { coragem: 0.7, intelecto: 0.4, disciplina: 0.3, afeto: -0.2 },
  dark: { coragem: 0.5, intelecto: 0.4, afeto: -0.7, disciplina: -0.1 },
  steel: { disciplina: 0.9, intelecto: 0.3, afeto: -0.3, energia: -0.3 },
  fairy: { afeto: 0.9, curiosidade: 0.3, coragem: -0.2, intelecto: 0.1 },
}

/** Onde a espécie vive, e o que isso sugere sobre o temperamento. */
const HABITAT_TRAITS: Record<string, Contribution> = {
  cave: { intelecto: 0.4, afeto: -0.4, curiosidade: 0.2, energia: -0.2 },
  forest: { afeto: 0.4, curiosidade: 0.3, disciplina: 0.2 },
  grassland: { afeto: 0.5, energia: 0.3, curiosidade: 0.1 },
  mountain: { coragem: 0.6, disciplina: 0.4, energia: -0.2 },
  rare: { curiosidade: 0.7, intelecto: 0.4, afeto: -0.3 },
  'rough-terrain': { coragem: 0.5, disciplina: 0.4, curiosidade: 0.2 },
  sea: { intelecto: 0.3, curiosidade: 0.4, disciplina: 0.2 },
  urban: { afeto: 0.6, intelecto: 0.2, curiosidade: -0.2 },
  'waters-edge': { afeto: 0.3, disciplina: 0.3, curiosidade: 0.2 },
}

/** Ritmo de amadurecimento — quem cresce devagar tende a ser mais constante. */
const GROWTH_TRAITS: Record<string, Contribution> = {
  slow: { disciplina: 0.6, energia: -0.3 },
  'medium-slow': { disciplina: 0.35, intelecto: 0.2 },
  medium: {},
  fast: { energia: 0.5, curiosidade: 0.2, disciplina: -0.2 },
  'slow-then-very-fast': { curiosidade: 0.5, intelecto: 0.3 },
  'fast-then-very-slow': { afeto: 0.4, disciplina: 0.2 },
}

/** Formato do corpo — pega sinais leves de destreza e mobilidade. */
const SHAPE_TRAITS: Record<string, Contribution> = {
  upright: { intelecto: 0.3, coragem: 0.2 },
  humanoid: { intelecto: 0.4, afeto: 0.2 },
  wings: { curiosidade: 0.5, energia: 0.3 },
  fish: { energia: 0.2, curiosidade: 0.2 },
  armor: { disciplina: 0.5, coragem: 0.2 },
  blob: { afeto: 0.3, disciplina: -0.2 },
  ball: { afeto: 0.3, energia: 0.2 },
  quadruped: { disciplina: 0.2, coragem: 0.2 },
  arms: { coragem: 0.3 },
  tentacles: { intelecto: 0.2, afeto: -0.2 },
  squiggle: { curiosidade: 0.3, energia: 0.2 },
  heads: { intelecto: 0.2, coragem: 0.3 },
  legs: { energia: 0.3 },
  bug_wings: { curiosidade: 0.4, energia: 0.3 },
}

// ------------------------------------------------------------------ utilitários

/**
 * Converte valores em percentis 0..1 preservando a ordem e empatando ties na
 * média — é o que garante que cada eixo cubra a faixa inteira uniformemente.
 */
export function percentileRanks(values: number[]): number[] {
  const n = values.length
  if (n === 0) return []
  if (n === 1) return [0.5]

  const order = values
    .map((value, index) => ({ value, index }))
    .sort((a, b) => a.value - b.value)

  const ranks = new Array<number>(n)
  let i = 0
  while (i < n) {
    let j = i
    while (j + 1 < n && order[j + 1].value === order[i].value) j++
    const averageRank = (i + j) / 2
    for (let k = i; k <= j; k++) {
      ranks[order[k].index] = averageRank / (n - 1)
    }
    i = j + 1
  }
  return ranks
}

function addContribution(target: TraitVector, contribution: Contribution, weight = 1) {
  for (const [trait, value] of Object.entries(contribution)) {
    target[trait as TraitId] += value * weight
  }
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))

// -------------------------------------------------------------------- raridade

/**
 * Classifica a raridade a partir de campos da API — sem lista manual de nomes.
 * `capture_rate` vai de 3 (quase impossível) a 255 (trivial); BST alto denota
 * as linhas pseudo-lendárias como Dragonite, Tyranitar e Garchomp.
 *
 * Os cortes são escolhidos pela distribuição real do pool, não por números
 * redondos: `captureRate <= 45` parece um filtro de raro mas 45 é justamente o
 * valor modal de qualquer evoluído, e sozinho marcaria 40% das espécies como
 * "raras" — um tier que cobre 40% do pool não informa nada a quem joga.
 */
export function rarityTierOf(p: PokemonRecord): RarityTier {
  if (p.isMythical) return 'mitico'
  if (p.isLegendary) return 'lendario'
  if (p.bst >= 600) return 'ultra-raro'
  if (p.captureRate <= 30 || p.bst >= 525) return 'raro'
  if (p.captureRate <= 90 || p.bst >= 450) return 'incomum'
  return 'comum'
}

/**
 * Peso de sorteio por raridade.
 *
 * A tabela não desce junto com a raridade, e isso é de propósito: as fatias de
 * resultado são um pedido de produto — ultra-raro em 10%, lendário em 5%,
 * mítico em 1% —, e estes pesos são a solução para esses alvos, não uma escala
 * de "quão especial" cada tier é.
 *
 * Os números saem de `pnpm tsx scripts/calibra-raridade.ts`, que ajusta por
 * iteração até as fatias baterem e mede o custo em afinidade a cada passo.
 * Medido com estes pesos: ultra 9.9% · lendário 4.9% · mítico 1.0%.
 *
 * Por que 1239 em ultra-raro, um número que parece absurdo: são só 12 espécies
 * (BST ≥ 600 fora de lendário/mítico), e elas chegam aos 60 finalistas em ~20%
 * dos perfis. Para ocupar 10% do resultado, precisam ganhar em metade das vezes
 * em que aparecem — e como competem com pesos de ordem 1, isso exige um peso
 * dessa ordem. Na prática o tier virou "se um ultra-raro entrou nos finalistas,
 * ele quase sempre leva".
 *
 * O preço, medido: o gap mediano até o melhor finalista foi de 0.6 para 0.8, o
 * p90 de 4.8 para 5.8, e a correlação usuário↔Pokémon de 0.771 para 0.764. Tudo
 * dentro do que a suíte cobra, mas a direção é essa — cada ponto de raridade
 * sai de algum lugar da afinidade.
 *
 * Teto de cada tier (fração de perfis em que ele aparece entre os finalistas, o
 * limite que nenhum peso ultrapassa): ultra-raro 20% · lendário 70% · mítico
 * 43%. É o que torna estes alvos possíveis; um alvo de 25% em ultra-raro, não.
 */
export const RARITY_WEIGHT: Record<RarityTier, number> = {
  comum: 0.8,
  incomum: 0.95,
  raro: 1.6,
  'ultra-raro': 1239,
  lendario: 1.14,
  mitico: 0.43,
}

export const RARITY_LABEL: Record<RarityTier, string> = {
  comum: 'Comum',
  incomum: 'Incomum',
  raro: 'Raro',
  'ultra-raro': 'Ultra-raro',
  lendario: 'Lendário',
  mitico: 'Mítico',
}

/**
 * Um inicial é um companheiro que ainda tem estrada pela frente, então formas
 * base pesam mais que evoluções finais — sem zerar ninguém.
 */
export function starterFitOf(p: PokemonRecord): number {
  // reforçado junto com a queda de TEMPERATURE: com a afinidade pesando mais,
  // a preferência por formas base precisava de mais contraste para sobreviver
  const byStage = p.stage === 0 ? 1 : p.stage === 1 ? 0.45 : 0.22
  // um bebê (Pichu, Igglybuff) é um começo ainda mais literal
  return p.isBaby ? Math.min(1, byStage * 1.15) : byStage
}

// ------------------------------------------------------------------- projeção

/** Vetor cru de um Pokémon, antes da normalização por percentil no pool. */
function rawTraitVector(
  p: PokemonRecord,
  statPct: Record<'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe', number>,
  weightPct: number,
  hatchPct: number,
): TraitVector {
  const vector = emptyVector()

  // 1. stats (45%)
  addContribution(
    vector,
    {
      coragem: 0.7 * statPct.atk + 0.3 * statPct.spe,
      disciplina: 0.4 * statPct.def + 0.35 * statPct.spd + 0.25 * statPct.hp,
      energia: 0.85 * statPct.spe + 0.15 * statPct.atk,
      intelecto: 0.65 * statPct.spa + 0.35 * statPct.spd,
      afeto: 0.55 * statPct.hp + 0.45 * (1 - statPct.atk),
      // spe entra fraco de propósito: velocidade já define `energia`, e apoiar
      // curiosidade nela também deixava os dois eixos redundantes (r ≈ 0.76).
      // Curiosidade aqui é alcance mental e recusa a se entrincheirar.
      curiosidade: 0.35 * statPct.spa + 0.45 * (1 - statPct.def) + 0.2 * statPct.spe,
    },
    0.45,
  )

  // 2. tipos (35%) — tipos duplos dividem o peso, o primário pesa mais
  const typeWeights = p.types.length === 2 ? [0.62, 0.38] : [1]
  p.types.forEach((type, index) => {
    const contribution = TYPE_TRAITS[type]
    if (!contribution) return
    // a matriz vive em -1..1; recentraliza para 0..1 antes de somar
    for (const trait of TRAIT_IDS) {
      const value = contribution[trait] ?? 0
      vector[trait] += clamp01((value + 1) / 2) * typeWeights[index] * 0.35
    }
  })

  // 3. espécie (20%)
  const meta = emptyVector()
  // base_happiness vai de 0 a 140 no pool; é o sinal mais direto de afeto
  addContribution(meta, { afeto: clamp01(p.happiness / 140) }, 1.2)
  addContribution(meta, HABITAT_TRAITS[p.habitat ?? ''] ?? {}, 0.5)
  addContribution(meta, GROWTH_TRAITS[p.growthRate] ?? {}, 0.5)
  addContribution(meta, SHAPE_TRAITS[p.shape ?? ''] ?? {}, 0.3)
  addContribution(
    meta,
    {
      // difícil de capturar sugere temperamento arisco e independente
      coragem: 1 - clamp01(p.captureRate / 255),
      // muitos ciclos até chocar sugere um começo lento e paciente
      disciplina: 0.6 * hatchPct + 0.4 * (p.stage / 2),
      // corpo leve costuma acompanhar um jeito mais ágil
      energia: 1 - weightPct,
      // quem ainda tem evolução pela frente é quem ainda está virando algo
      curiosidade: p.evolves ? 0.8 : 0.25,
    },
    0.5,
  )
  for (const trait of TRAIT_IDS) {
    vector[trait] += meta[trait] * 0.2
  }

  return vector
}

/**
 * Projeta o pool inteiro no espaço de traços.
 *
 * Precisa receber o pool completo de uma vez porque tanto os percentis de stat
 * quanto a normalização final são relativos ao conjunto.
 */
export function buildScoredPool(pool: PokemonRecord[]): ScoredPokemon[] {
  const statPercentiles = {
    hp: percentileRanks(pool.map((p) => p.stats.hp)),
    atk: percentileRanks(pool.map((p) => p.stats.atk)),
    def: percentileRanks(pool.map((p) => p.stats.def)),
    spa: percentileRanks(pool.map((p) => p.stats.spa)),
    spd: percentileRanks(pool.map((p) => p.stats.spd)),
    spe: percentileRanks(pool.map((p) => p.stats.spe)),
  }
  const weightPercentiles = percentileRanks(pool.map((p) => p.weight))
  const hatchPercentiles = percentileRanks(pool.map((p) => p.hatchCounter))

  const rawVectors = pool.map((p, i) =>
    rawTraitVector(
      p,
      {
        hp: statPercentiles.hp[i],
        atk: statPercentiles.atk[i],
        def: statPercentiles.def[i],
        spa: statPercentiles.spa[i],
        spd: statPercentiles.spd[i],
        spe: statPercentiles.spe[i],
      },
      weightPercentiles[i],
      hatchPercentiles[i],
    ),
  )

  // normaliza cada eixo por percentil: 0..100 uniformemente ocupado
  const normalized: Record<TraitId, number[]> = {} as Record<TraitId, number[]>
  for (const trait of TRAIT_IDS) {
    normalized[trait] = percentileRanks(rawVectors.map((v) => v[trait])).map(
      (r) => r * 100,
    )
  }

  return pool.map((p, i) => {
    const traits = emptyVector()
    for (const trait of TRAIT_IDS) {
      traits[trait] = Math.round(normalized[trait][i] * 10) / 10
    }
    const rarity = rarityTierOf(p)
    return {
      ...p,
      traits,
      environment: environmentOf(p),
      rarity,
      rarityWeight: RARITY_WEIGHT[rarity],
      starterFit: starterFitOf(p),
    }
  })
}
