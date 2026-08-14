/**
 * Relatório de validação do cálculo de afinidade.
 *
 * Roda: pnpm validate
 *
 * A suíte em tests/ trava esses números como asserções; este script existe
 * para OLHAR para eles — quando um limite falha, é aqui que se enxerga o quê
 * exatamente saiu do lugar.
 */
import {
  POOL,
  monteCarlo,
  normalizedEntropy,
  pearson,
  personaFor,
  randomAnswers,
  speciesCounts,
  traitCorrelations,
} from '../tests/helpers'
import { match } from '../src/lib/match/engine'
import { userTraitVector } from '../src/lib/match/calibrate'
import { QUIZ } from '../src/lib/match/quiz'
import { seededRandom } from '../src/lib/match/rng'
import { TRAIT_IDS, type RarityTier } from '../src/lib/match/types'
import { displayName } from '../src/lib/match/narrative'

const N = Number(process.env.N ?? 20000)

const pct = (x: number) => `${(x * 100).toFixed(2)}%`
const num = (x: number, digits = 1) => x.toFixed(digits)
const pad = (s: string, width: number) => s.padEnd(width)

function heading(title: string) {
  console.log(`\n\x1b[1m${title}\x1b[0m`)
  console.log('─'.repeat(title.length))
}

// ------------------------------------------------------------------ 1. o pool

heading('1. Pool')
console.log(`Espécies: ${POOL.length}`)

const rarityCounts = new Map<RarityTier, number>()
for (const p of POOL) rarityCounts.set(p.rarity, (rarityCounts.get(p.rarity) ?? 0) + 1)
for (const [tier, count] of [...rarityCounts].sort((a, b) => b[1] - a[1])) {
  console.log(`  ${pad(tier, 12)} ${String(count).padStart(4)}  ${pct(count / POOL.length)}`)
}

// -------------------------------------------------- 2. eixos dos Pokémon

heading('2. Eixos do pool (após normalização por percentil)')
console.log(`  ${pad('eixo', 13)} ${pad('média', 8)} ${pad('desvio', 8)} ${pad('min', 7)} max`)
for (const trait of TRAIT_IDS) {
  const values = POOL.map((p) => p.traits[trait])
  const mean = values.reduce((a, b) => a + b, 0) / values.length
  const sd = Math.sqrt(
    values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / values.length,
  )
  console.log(
    `  ${pad(trait, 13)} ${pad(num(mean), 8)} ${pad(num(sd), 8)} ` +
      `${pad(num(Math.min(...values)), 7)} ${num(Math.max(...values))}`,
  )
}

console.log('\n  Correlação entre eixos (eixos redundantes seriam ~1.0):')
console.log(`  ${pad('', 13)}${TRAIT_IDS.map((t) => pad(t.slice(0, 6), 8)).join('')}`)
let maxCrossCorrelation = 0
for (const a of TRAIT_IDS) {
  const row = TRAIT_IDS.map((b) => {
    const r = pearson(
      POOL.map((p) => p.traits[a]),
      POOL.map((p) => p.traits[b]),
    )
    if (a !== b) maxCrossCorrelation = Math.max(maxCrossCorrelation, Math.abs(r))
    return pad(num(r, 2), 8)
  })
  console.log(`  ${pad(a, 13)}${row.join('')}`)
}
console.log(`  maior correlação fora da diagonal: ${num(maxCrossCorrelation, 3)}`)

// ------------------------------------------------- 3. calibração do usuário

heading(`3. Calibração do usuário (${N} perfis aleatórios)`)
const calibrationRandom = seededRandom('calibracao')
const userVectors = Array.from({ length: N }, () =>
  userTraitVector(randomAnswers(calibrationRandom)),
)

console.log('  Histograma por decil — uniforme ideal = 10% em cada')
for (const trait of TRAIT_IDS) {
  const deciles = new Array(10).fill(0)
  for (const vector of userVectors) {
    deciles[Math.min(9, Math.floor(vector[trait] / 10))]++
  }
  const bars = deciles.map((d) => pad(pct(d / N).replace('%', ''), 7)).join('')
  const worst = Math.max(...deciles.map((d) => Math.abs(d / N - 0.1)))
  console.log(`  ${pad(trait, 13)}${bars}  (desvio máx ${pct(worst)})`)
}

// ------------------------------------------------------------ 4. cobertura

heading(`4. Cobertura do resultado (${N} perfis)`)
const samples = monteCarlo(N)
const counts = speciesCounts(samples)
const ranked = [...counts].sort((a, b) => b[1] - a[1])

console.log(`  Espécies distintas entregues: ${counts.size} de ${POOL.length}`)
console.log(`  Entropia normalizada: ${num(normalizedEntropy([...counts.values()]), 3)}`)
console.log(`  Fatia do mais frequente: ${pct(ranked[0][1] / N)}`)
console.log('\n  Top 10:')
for (const [id, count] of ranked.slice(0, 10)) {
  const p = POOL.find((x) => x.id === id)!
  console.log(
    `    ${pad(displayName(p.name), 16)} ${pad(pct(count / N), 8)} ${p.rarity}`,
  )
}

// -------------------------------------------------------------- 5. raridade

heading('5. Raridade no resultado')
const outcomeRarity = new Map<RarityTier, number>()
for (const { result } of samples) {
  outcomeRarity.set(
    result.pokemon.rarity,
    (outcomeRarity.get(result.pokemon.rarity) ?? 0) + 1,
  )
}
console.log(`  ${pad('tier', 12)} ${pad('no pool', 10)} no resultado`)
for (const tier of [
  'comum',
  'incomum',
  'raro',
  'ultra-raro',
  'lendario',
  'mitico',
] as RarityTier[]) {
  const inPool = (rarityCounts.get(tier) ?? 0) / POOL.length
  const inResult = (outcomeRarity.get(tier) ?? 0) / N
  console.log(`  ${pad(tier, 12)} ${pad(pct(inPool), 10)} ${pct(inResult)}`)
}

// alcançabilidade: um lendário chega a entrar na disputa alguma vez?
let profilesWithLegendaryCandidate = 0
for (const { result } of samples.slice(0, 2000)) {
  if (result.runnersUp.some((r) => r.pokemon.isLegendary || r.pokemon.isMythical)) {
    profilesWithLegendaryCandidate++
  }
}
console.log(
  `\n  Perfis (de 2000) com lendário/mítico entre os finalistas: ${profilesWithLegendaryCandidate}`,
)

// ---------------------------------------------------------- 6. validade

heading('6. Validade — o Pokémon entregue reflete o usuário?')
console.log('  Correlação entre o eixo do usuário e o mesmo eixo do Pokémon:')
const correlations = traitCorrelations(samples)
for (const trait of TRAIT_IDS) {
  const r = correlations[trait]
  const bar = '█'.repeat(Math.max(0, Math.round(r * 30)))
  console.log(`  ${pad(trait, 13)} ${pad(num(r, 3), 7)} ${bar}`)
}
const meanCorrelation =
  TRAIT_IDS.reduce((a, t) => a + correlations[t], 0) / TRAIT_IDS.length
console.log(`  média: ${num(meanCorrelation, 3)}`)

const affinities = samples.map((s) => s.result.affinity)
affinities.sort((a, b) => a - b)
console.log(
  `\n  Afinidade: min ${num(affinities[0])} · p5 ${num(affinities[Math.floor(N * 0.05)])} ` +
    `· mediana ${num(affinities[Math.floor(N * 0.5)])} · max ${num(affinities[N - 1])}`,
)

// ----------------------------------------------------------- 7. personas

heading('7. Validade de face — perfis extremos')
console.log('  Quem responde tudo puxando um eixo recebe um Pokémon forte nesse eixo?')
for (const trait of TRAIT_IDS) {
  for (const direction of [1, -1] as const) {
    const answers = personaFor(trait, direction)
    const result = match(POOL, answers)
    const arrow = direction === 1 ? '↑' : '↓'
    console.log(
      `  ${pad(`${trait} ${arrow}`, 16)} usuário ${pad(num(result.userTraits[trait]), 6)} ` +
        `→ ${pad(displayName(result.pokemon.name), 16)} ` +
        `${pad(num(result.pokemon.traits[trait]), 6)} ` +
        `[${result.pokemon.types.join('/')}] afinidade ${num(result.affinity)}`,
    )
  }
}

// -------------------------------------------------------- 8. sensibilidade

heading('8. Sensibilidade — cada pergunta muda o resultado?')
const sensitivityRandom = seededRandom('sensibilidade')
const PROBES = 400
console.log('  Trocar só esta resposta muda o Pokémon entregue em:')
for (const question of QUIZ) {
  let changed = 0
  let trials = 0

  for (let i = 0; i < PROBES; i++) {
    const base = randomAnswers(sensitivityRandom)
    const baseResult = match(POOL, base)

    for (const option of question.options) {
      if (option.id === base[question.id]) continue
      const variant = { ...base, [question.id]: option.id }
      if (match(POOL, variant).pokemon.id !== baseResult.pokemon.id) changed++
      trials++
    }
  }

  const rate = changed / trials
  const bar = '█'.repeat(Math.round(rate * 30))
  console.log(`  ${pad(question.id, 14)} ${pad(pct(rate), 9)} ${bar}`)
}

console.log()
