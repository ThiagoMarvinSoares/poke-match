/** Medição do canal de contexto (ambiente + região). Descartável, roda com tsx. */
import {
  POOL,
  monteCarlo,
  monteCarloWithContext,
  randomAnswers,
  speciesCounts,
  traitCorrelations,
} from '../tests/helpers'
import { match } from '../src/lib/match/engine'
import { dominantEnvironment, habitatAgreement } from '../src/lib/match/environment'
import { seededRandom } from '../src/lib/match/rng'
import { TRAIT_IDS } from '../src/lib/match/types'

const N = 4000
const meanCorrelation = (samples: ReturnType<typeof monteCarlo>) => {
  const c = traitCorrelations(samples)
  return TRAIT_IDS.reduce((a, t) => a + c[t], 0) / 6
}

const puro = monteCarlo(N)
const comContexto = monteCarloWithContext(N)

console.log(
  'correlação de personalidade — sem contexto:',
  meanCorrelation(puro).toFixed(3),
  '| com contexto:',
  meanCorrelation(comContexto).toFixed(3),
)
console.log(
  'espécies distintas — sem:',
  speciesCounts(puro).size,
  '| com:',
  speciesCounts(comContexto).size,
)

const agreement = habitatAgreement(POOL)
console.log(
  `\nambiente derivado vs habitat real: top1 ${(100 * agreement.top1).toFixed(1)}% · ` +
    `top2 ${(100 * agreement.top2).toFixed(1)}% · ` +
    `baseline ${(100 * agreement.majorityBaseline).toFixed(1)}%`,
)

console.log('\nViés de região:')
for (const gen of [1, 4, 9]) {
  const samples = monteCarloWithContext(2500, `reg${gen}`, gen)
  const hit = samples.filter((s) => s.result.pokemon.generation === gen).length / 2500
  const base = POOL.filter((p) => p.generation === gen).length / POOL.length
  console.log(
    `  gen${gen}: entregues ${(100 * hit).toFixed(1)}% · no pool ${(100 * base).toFixed(1)}%` +
      ` · ganho ${(hit / base).toFixed(1)}x`,
  )
}

console.log('\nViés de ambiente:')
const cenarios = [
  ['agua', 'praia', 'mar'],
  ['ar', 'velocidade', 'ceu'],
  ['toca', 'casa', 'caverna'],
  ['mata', 'trilha', 'floresta'],
] as const

for (const [casa, lazer, alvo] of cenarios) {
  const random = seededRandom(`forced-${alvo}`)
  let hit = 0

  for (let i = 0; i < 2500; i++) {
    const answers = randomAnswers(random)
    answers.casa = casa
    answers.lazer = lazer
    if (dominantEnvironment(match(POOL, answers).pokemon.environment) === alvo) hit++
  }

  const base =
    POOL.filter((p) => dominantEnvironment(p.environment) === alvo).length / POOL.length
  console.log(
    `  ${alvo.padEnd(9)} entregues ${(100 * hit) / 2500}% · no pool ${(100 * base).toFixed(1)}%` +
      ` · ganho ${(hit / 2500 / base).toFixed(1)}x`,
  )
}
