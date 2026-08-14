/**
 * Calibra os pesos de raridade para fatias-alvo de resultado.
 *
 * Roda: pnpm tsx scripts/calibra-raridade.ts
 *
 * Duas etapas:
 *
 *   1. TETO — nenhum peso faz uma espécie ser sorteada se ela não chegou aos 60
 *      finalistas por afinidade. A fatia máxima de um tier é, portanto, a fração
 *      de perfis em que ele aparece entre os finalistas. Medir isso primeiro
 *      evita perseguir um alvo impossível.
 *   2. AJUSTE — atualização multiplicativa (peso ×= alvo/medido) até as fatias
 *      baterem, com o custo em afinidade medido a cada passo.
 */
import { match } from '../src/lib/match/engine'
import { seededRandom } from '../src/lib/match/rng'
import { TRAIT_IDS, type RarityTier, type ScoredPokemon } from '../src/lib/match/types'
import { POOL, pearson, personaFor, randomFullAnswers } from '../tests/helpers'

const TIERS: RarityTier[] = [
  'comum',
  'incomum',
  'raro',
  'ultra-raro',
  'lendario',
  'mitico',
]

/** As fatias de resultado pedidas, por tier. */
const ALVO: Partial<Record<RarityTier, number>> = {
  'ultra-raro': 0.1,
  lendario: 0.05,
  mitico: 0.01,
}

const pct = (x: number) => `${(x * 100).toFixed(2)}%`

// ------------------------------------------------------------------- 1. teto

const N_TETO = 6000
const randomTeto = seededRandom('teto')
const presenca = Object.fromEntries(TIERS.map((t) => [t, 0])) as Record<
  RarityTier,
  number
>

for (let i = 0; i < N_TETO; i++) {
  const resultado = match(POOL, randomFullAnswers(randomTeto), { name: 'Thiago' })
  const finalistas = [resultado.pokemon, ...resultado.runnersUp.map((r) => r.pokemon)]
  // runnersUp traz só 4; para o teto real precisamos dos 60, então conta-se
  // sobre os finalistas visíveis + o entregue e usa-se isso como piso do teto
  const tiersPresentes = new Set(finalistas.map((p) => p.rarity))
  for (const tier of tiersPresentes) presenca[tier]++
}

console.log(`\nTeto por tier — em quantos perfis o tier aparece entre os 5 mostrados`)
console.log('─'.repeat(70))
console.log('(piso do teto: com os 60 finalistas o número é maior, mas a ordem de')
console.log(' grandeza é esta — e é ela que limita a fatia alcançável)\n')
for (const tier of TIERS) {
  const especies = POOL.filter((p) => p.rarity === tier).length
  console.log(
    `  ${tier.padEnd(12)} ${String(especies).padStart(4)} espécies   presente em ${pct(presenca[tier] / N_TETO).padStart(7)} dos perfis`,
  )
}

// ----------------------------------------------------------------- 2. ajuste

const N = 8000
const PASSOS = 34

let pesos: Record<RarityTier, number> = {
  comum: 0.8,
  incomum: 0.95,
  raro: 1.6,
  'ultra-raro': 0.9,
  lendario: 0.05,
  mitico: 0.015,
}

function medir(pesos: Record<RarityTier, number>) {
  const pool: ScoredPokemon[] = POOL.map((p) => ({
    ...p,
    rarityWeight: pesos[p.rarity],
  }))
  const random = seededRandom('calibra')
  const resultados = Array.from({ length: N }, () =>
    match(pool, randomFullAnswers(random), { name: 'Thiago' }),
  )

  const fatias = Object.fromEntries(
    TIERS.map((t) => [t, resultados.filter((r) => r.pokemon.rarity === t).length / N]),
  ) as Record<RarityTier, number>

  const gaps = resultados
    .map((r) => Math.max(0, (r.runnersUp[0]?.affinity ?? r.affinity) - r.affinity))
    .sort((a, b) => a - b)

  const correlacao =
    TRAIT_IDS.reduce(
      (acc, t) =>
        acc +
        pearson(
          resultados.map((r) => r.userTraits[t]),
          resultados.map((r) => r.pokemon.traits[t]),
        ),
      0,
    ) / TRAIT_IDS.length

  // validade de face sobre vários nomes, como na suíte
  const NOMES = ['', 'Ash', 'Thiago', 'Marina', 'Misty', 'Brock', 'Gary', 'Serena']
  let violacoes = 0
  for (const trait of TRAIT_IDS) {
    for (const name of NOMES) {
      if (match(pool, personaFor(trait, 1), { name }).pokemon.traits[trait] <= 60) {
        violacoes++
      }
      if (match(pool, personaFor(trait, -1), { name }).pokemon.traits[trait] >= 50) {
        violacoes++
      }
    }
  }

  return {
    fatias,
    gapMediana: gaps[Math.floor(N * 0.5)],
    gapP90: gaps[Math.floor(N * 0.9)],
    correlacao,
    violacoes,
    casos: TRAIT_IDS.length * NOMES.length * 2,
    especies: new Set(resultados.map((r) => r.pokemon.id)).size,
  }
}

console.log(`\n\nAjuste — ${N.toLocaleString('pt-BR')} perfis por passo`)
console.log('─'.repeat(96))
console.log(
  'passo    ultra     lend      mit   |  pesos ultra/lend/mit        gapMed  gapP90   corr   face',
)

for (let passo = 0; passo <= PASSOS; passo++) {
  const m = medir(pesos)

  console.log(
    [
      String(passo).padStart(5),
      pct(m.fatias['ultra-raro']).padStart(8),
      pct(m.fatias.lendario).padStart(8),
      pct(m.fatias.mitico).padStart(8),
      ' | ',
      `${pesos['ultra-raro'].toFixed(2)}/${pesos.lendario.toFixed(2)}/${pesos.mitico.toFixed(2)}`.padEnd(
        22,
      ),
      m.gapMediana.toFixed(1).padStart(6),
      m.gapP90.toFixed(1).padStart(7),
      m.correlacao.toFixed(3).padStart(6),
      `${m.violacoes}/${m.casos}`.padStart(7),
    ].join(' '),
  )

  if (passo === PASSOS) break

  // atualização multiplicativa amortecida; teto de 1e4 no peso para o loop não
  // fugir quando o alvo é inalcançável
  const proximos = { ...pesos }
  for (const [tier, alvo] of Object.entries(ALVO) as [RarityTier, number][]) {
    const medido = Math.max(m.fatias[tier], 1 / N)
    const razao = Math.min(4, Math.max(0.25, alvo / medido))
    proximos[tier] = Math.min(1e4, pesos[tier] * Math.pow(razao, 0.6))
  }
  pesos = proximos
}

console.log('\nPesos finais:')
console.log(
  '  ' +
    TIERS.map(
      (t) =>
        `${t}: ${pesos[t] < 0.01 ? pesos[t].toExponential(2) : pesos[t].toFixed(3)}`,
    ).join('\n  '),
)
