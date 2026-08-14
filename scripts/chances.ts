/**
 * Qual a chance de cada Pokémon sair?
 *
 * Roda: pnpm tsx scripts/chances.ts
 *
 * A pergunta tem duas respostas, e as duas estão aqui:
 *
 *   1. POPULAÇÃO — de todas as combinações de resposta possíveis, que fatia leva
 *      cada espécie. É a leitura "qual a chance de eu tirar um Charizard" antes
 *      de responder o quiz.
 *   2. UMA PESSOA — depois de responder, a chance não existe mais: a semente vem
 *      das respostas e o resultado é o mesmo sempre. O que existe é a chance que
 *      cada um dos 60 finalistas TINHA naquele sorteio, e é isso que a segunda
 *      metade do relatório mostra.
 */
import { match, CANDIDATE_POOL, TEMPERATURE } from '../src/lib/match/engine'
import { seededRandom } from '../src/lib/match/rng'
import { POOL, randomFullAnswers, speciesCounts } from '../tests/helpers'
import type { RarityTier } from '../src/lib/match/types'

const N = 60_000
const random = seededRandom('chances')

const bold = (s: string) => `\x1b[1m${s}\x1b[0m`
const pct = (x: number) => `${(x * 100).toFixed(3)}%`

// ---------------------------------------------------------------- população

const results = Array.from({ length: N }, () => {
  const answers = randomFullAnswers(random)
  return match(POOL, answers, { name: '' })
})

const counts = speciesCounts(results.map((result) => ({ answers: {}, result })))
const byId = new Map(POOL.map((p) => [p.id, p]))

const ranked = [...counts.entries()]
  .map(([id, count]) => ({ pokemon: byId.get(id)!, chance: count / N }))
  .sort((a, b) => b.chance - a.chance)

console.log(
  bold(`\nChance de cada espécie — ${N.toLocaleString('pt-BR')} perfis aleatórios`),
)
console.log('─'.repeat(64))
console.log(
  `Espécies que apareceram ao menos uma vez: ${ranked.length} de ${POOL.length}`,
)
console.log(`Chance média por espécie (uniforme seria): ${pct(1 / POOL.length)}`)

console.log(bold('\nMais prováveis'))
for (const { pokemon, chance } of ranked.slice(0, 12)) {
  console.log(
    `  ${pokemon.name.padEnd(14)} ${pct(chance).padStart(8)}   ${pokemon.rarity.padEnd(11)} peso raridade ${pokemon.rarityWeight.toFixed(2)} · cara de inicial ${pokemon.starterFit.toFixed(2)}`,
  )
}

console.log(bold('\nMenos prováveis (entre as que apareceram)'))
for (const { pokemon, chance } of ranked.slice(-8)) {
  console.log(
    `  ${pokemon.name.padEnd(14)} ${pct(chance).padStart(8)}   ${pokemon.rarity.padEnd(11)} peso raridade ${pokemon.rarityWeight.toFixed(2)} · cara de inicial ${pokemon.starterFit.toFixed(2)}`,
  )
}

const ausentes = POOL.filter((p) => !counts.has(p.id))
console.log(
  bold(
    `\nNão saíram nenhuma vez em ${N.toLocaleString('pt-BR')} sorteios: ${ausentes.length}`,
  ),
)
console.log(
  '  ' +
    ausentes
      .slice(0, 14)
      .map((p) => `${p.name} (${p.rarity})`)
      .join(', ') +
    (ausentes.length > 14 ? ', …' : ''),
)

// -------------------------------------------------------------- por raridade

console.log(bold('\nPor tier de raridade'))
console.log('─'.repeat(64))
const tiers: RarityTier[] = [
  'comum',
  'incomum',
  'raro',
  'ultra-raro',
  'lendario',
  'mitico',
]
console.log('  tier          espécies   fatia do pool   chance de sair   por espécie')
for (const tier of tiers) {
  const especies = POOL.filter((p) => p.rarity === tier)
  const saidas = results.filter((r) => r.pokemon.rarity === tier).length
  console.log(
    `  ${tier.padEnd(13)} ${String(especies.length).padStart(5)}   ${pct(especies.length / POOL.length).padStart(13)}   ${pct(saidas / N).padStart(13)}   ${pct(saidas / N / especies.length).padStart(11)}`,
  )
}

// ------------------------------------------------------------- uma pessoa só

console.log(bold('\nDepois de responder: a chance que cada finalista tinha'))
console.log('─'.repeat(64))
console.log(
  `O sorteio usa os ${CANDIDATE_POOL} de maior afinidade, com peso\n  exp((afinidade − melhor) / ${TEMPERATURE}) × peso de raridade × cara de inicial\n`,
)

const exemplo = match(POOL, randomFullAnswers(seededRandom('exemplo')), {
  name: 'Thiago',
})

// reconstrói os pesos do sorteio deste perfil para mostrar a chance de cada um
const finalistas = [
  { pokemon: exemplo.pokemon, affinity: exemplo.affinity },
  ...exemplo.runnersUp,
]
const melhor = Math.max(...finalistas.map((f) => f.affinity))
const pesos = finalistas.map(
  (f) =>
    Math.exp((f.affinity - melhor) / TEMPERATURE) *
    f.pokemon.rarityWeight *
    f.pokemon.starterFit,
)
const soma = pesos.reduce((a, b) => a + b, 0)

console.log(
  `  Perfil de exemplo — entregue: ${exemplo.pokemon.name} (${exemplo.affinity})`,
)
console.log('  Entre os 5 que a tela mostra, a chance relativa de cada um era:')
finalistas.forEach((f, i) => {
  console.log(
    `    ${f.pokemon.name.padEnd(14)} afinidade ${String(f.affinity).padStart(5)}   ${pct(pesos[i] / soma).padStart(8)}   ${f.pokemon.rarity}`,
  )
})
console.log(
  '\n  (fatias entre esses cinco; os outros 55 finalistas dividem o resto do peso)',
)

// quanto o primeiro colocado leva, em média
const lideranca = results.filter((r) =>
  r.runnersUp.every((u) => u.affinity <= r.affinity),
)
console.log(
  bold(
    `\n  Em ${pct(lideranca.length / N)} dos perfis o entregue é o de maior afinidade entre os finalistas.`,
  ),
)

// e quando não é o primeiro, quanto ficou para trás
const gaps = results
  .map((r) => Math.max(0, (r.runnersUp[0]?.affinity ?? r.affinity) - r.affinity))
  .sort((a, b) => a - b)
const quantil = (q: number) => gaps[Math.floor(gaps.length * q)].toFixed(1)
console.log(
  `  Distância de afinidade até o melhor finalista: mediana ${quantil(0.5)} · p90 ${quantil(0.9)} · máx ${gaps[gaps.length - 1].toFixed(1)}`,
)

// ------------------------------------------------------------------- o nome

console.log(bold('\nO nome conta?'))
console.log('─'.repeat(64))
console.log(
  'O nome entra só na semente do sorteio (seedFrom), nunca na afinidade: não\n  muda o seu vetor de personalidade nem quem são os 60 finalistas — muda\n  qual deles é sorteado entre eles.\n',
)

const nomes = ['Thiago', 'Marina', 'Ash', 'Misty', 'Brock', 'Gary', 'Serena', '']
const perfis = 4000
const nomeRandom = seededRandom('efeito-do-nome')
let distintosTotal = 0
let mudouAlgum = 0
let mesmoVetor = 0

for (let i = 0; i < perfis; i++) {
  const answers = randomFullAnswers(nomeRandom)
  const porNome = nomes.map((name) => match(POOL, answers, { name }))
  const especies = new Set(porNome.map((r) => r.pokemon.id))

  distintosTotal += especies.size
  if (especies.size > 1) mudouAlgum++
  // o vetor de personalidade tem que ser idêntico para todos os nomes
  const vetores = new Set(porNome.map((r) => JSON.stringify(r.userTraits)))
  if (vetores.size === 1) mesmoVetor++
}

console.log(
  `  Com as MESMAS respostas e ${nomes.length} nomes diferentes (${perfis.toLocaleString('pt-BR')} perfis):`,
)
console.log(
  `    espécies distintas entregues, em média: ${(distintosTotal / perfis).toFixed(2)} de ${nomes.length}`,
)
console.log(`    perfis em que o nome mudou o resultado: ${pct(mudouAlgum / perfis)}`)
console.log(
  `    perfis em que o vetor de personalidade ficou idêntico: ${pct(mesmoVetor / perfis)}`,
)
