/**
 * Varredura dos pesos de raridade.
 *
 * Subir a chance de raro+ tem um preço: o sorteio passa a escolher candidatos de
 * afinidade mais baixa, porque o peso da raridade briga com o softmax da
 * afinidade. Este script mostra os dois lados juntos para a escolha ser feita
 * com número, e não por gosto.
 *
 * Roda: pnpm tsx scripts/sweep-raridade.ts
 */
import { match } from '../src/lib/match/engine'
import { seededRandom } from '../src/lib/match/rng'
import { TRAIT_IDS, type RarityTier, type ScoredPokemon } from '../src/lib/match/types'
import { POOL, pearson, personaFor, randomFullAnswers } from '../tests/helpers'

const N = 12_000
const TIERS: RarityTier[] = [
  'comum',
  'incomum',
  'raro',
  'ultra-raro',
  'lendario',
  'mitico',
]

type Tabela = { nome: string; pesos: Record<RarityTier, number> }

const TABELAS: Tabela[] = [
  {
    nome: 'atual',
    pesos: {
      comum: 1,
      incomum: 0.62,
      raro: 0.22,
      'ultra-raro': 0.018,
      lendario: 0.0028,
      mitico: 0.0007,
    },
  },
  {
    nome: '2× raro+',
    pesos: {
      comum: 1,
      incomum: 0.62,
      raro: 0.44,
      'ultra-raro': 0.036,
      lendario: 0.0056,
      mitico: 0.0014,
    },
  },
  {
    nome: 'achatada',
    pesos: {
      comum: 1,
      incomum: 0.75,
      raro: 0.6,
      'ultra-raro': 0.12,
      lendario: 0.02,
      mitico: 0.006,
    },
  },
  {
    nome: 'generosa',
    pesos: {
      comum: 1,
      incomum: 0.85,
      raro: 0.85,
      'ultra-raro': 0.3,
      lendario: 0.06,
      mitico: 0.02,
    },
  },
  {
    nome: 'raro 1.2',
    pesos: {
      comum: 0.9,
      incomum: 0.95,
      raro: 1.2,
      'ultra-raro': 0.6,
      lendario: 0.04,
      mitico: 0.012,
    },
  },
  {
    nome: 'raro 1.4',
    pesos: {
      comum: 0.85,
      incomum: 0.95,
      raro: 1.4,
      'ultra-raro': 0.75,
      lendario: 0.045,
      mitico: 0.013,
    },
  },
  {
    nome: 'raro forte',
    pesos: {
      comum: 1,
      incomum: 0.9,
      raro: 1,
      'ultra-raro': 0.45,
      lendario: 0.035,
      mitico: 0.01,
    },
  },
  {
    nome: 'raro acima',
    pesos: {
      comum: 0.8,
      incomum: 0.95,
      raro: 1.6,
      'ultra-raro': 0.9,
      lendario: 0.05,
      mitico: 0.015,
    },
  },
  {
    nome: 'raro dominante',
    pesos: {
      comum: 0.55,
      incomum: 0.9,
      raro: 2.4,
      'ultra-raro': 1.6,
      lendario: 0.08,
      mitico: 0.025,
    },
  },
  {
    nome: 'sem raridade',
    pesos: {
      comum: 1,
      incomum: 1,
      raro: 1,
      'ultra-raro': 1,
      lendario: 1,
      mitico: 1,
    },
  },
]

function repesar(pesos: Record<RarityTier, number>): ScoredPokemon[] {
  return POOL.map((p) => ({ ...p, rarityWeight: pesos[p.rarity] }))
}

const pct = (x: number) => `${(x * 100).toFixed(2)}%`

console.log(
  `\nVarredura com ${N.toLocaleString('pt-BR')} perfis por tabela.\n` +
    `"raro+" soma raro, ultra-raro, lendário e mítico.\n` +
    `gap = quanto de afinidade o entregue ficou atrás do melhor finalista.\n` +
    `Limites da suíte: gap mediano < 2 · gap p90 < 7 · correlação média > 0.7 ·\n` +
    `lendários < 1% · míticos < 0.5% (estes dois eu ajusto se a escolha pedir).\n`,
)

const cabecalho = [
  'tabela'.padEnd(14),
  'comum'.padStart(7),
  'incom'.padStart(7),
  'raro'.padStart(7),
  'ultra'.padStart(7),
  'lend'.padStart(7),
  'mit'.padStart(7),
  'raro+'.padStart(8),
  'gapMed'.padStart(7),
  'gapP90'.padStart(7),
  'corr'.padStart(6),
  'espécies'.padStart(9),
  'base'.padStart(7),
  'topEsp'.padStart(7),
  'folga'.padStart(8),
  'viol'.padStart(7),
  ' pior caso',
].join(' ')
console.log(cabecalho)
console.log('─'.repeat(cabecalho.length))

for (const { nome, pesos } of TABELAS) {
  const pool = repesar(pesos)
  const random = seededRandom('sweep')
  const resultados = Array.from({ length: N }, () =>
    match(pool, randomFullAnswers(random), { name: 'Thiago' }),
  )

  const fatia = (tier: RarityTier) =>
    resultados.filter((r) => r.pokemon.rarity === tier).length / N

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

  const raroPraCima =
    fatia('raro') + fatia('ultra-raro') + fatia('lendario') + fatia('mitico')

  // a suíte também cobra: formas base > 50% e nenhuma espécie passando de 3%
  const base = resultados.filter((r) => r.pokemon.stage === 0).length / N
  const contagem = new Map<number, number>()
  for (const r of resultados) {
    contagem.set(r.pokemon.id, (contagem.get(r.pokemon.id) ?? 0) + 1)
  }
  const topEspecie = Math.max(...contagem.values()) / N

  // Validade de face: o perfil extremo tem que receber um Pokémon do lado certo
  // do eixo (>70 no alto, <40 embaixo — os limites que a suíte cobra).
  //
  // Medido sobre vários nomes de propósito: o nome entra na semente, então um
  // único sorteio diz mais sobre a sorte daquele nome do que sobre a tabela.
  // `folga` é a pior margem encontrada; `viol` é quantos dos casos furam.
  const NOMES = ['', 'Ash', 'Thiago', 'Marina', 'Misty', 'Brock', 'Gary', 'Serena']
  let piorFolga = Infinity
  let piorCaso = ''
  let violacoes = 0
  let casos = 0

  for (const trait of TRAIT_IDS) {
    for (const name of NOMES) {
      const alto = match(pool, personaFor(trait, 1), { name }).pokemon
      const baixo = match(pool, personaFor(trait, -1), { name }).pokemon

      for (const [folga, quem, lado] of [
        [alto.traits[trait] - 70, alto.name, `${trait}↑`],
        [40 - baixo.traits[trait], baixo.name, `${trait}↓`],
      ] as [number, string, string][]) {
        casos++
        if (folga < 0) violacoes++
        if (folga < piorFolga) {
          piorFolga = folga
          piorCaso = `${lado} ${quem}`
        }
      }
    }
  }

  console.log(
    [
      nome.padEnd(14),
      ...TIERS.map((t) => pct(fatia(t)).padStart(7)),
      pct(raroPraCima).padStart(8),
      gaps[Math.floor(N * 0.5)].toFixed(1).padStart(7),
      gaps[Math.floor(N * 0.9)].toFixed(1).padStart(7),
      correlacao.toFixed(3).padStart(6),
      String(contagem.size).padStart(9),
      pct(base).padStart(7),
      pct(topEspecie).padStart(7),
      piorFolga.toFixed(1).padStart(8),
      `${violacoes}/${casos}`.padStart(7),
      ` ${piorCaso}`,
    ].join(' '),
  )
}
