/**
 * Validação do cálculo de afinidade.
 *
 * Cada bloco responde uma pergunta que alguém razoavelmente cético faria sobre
 * "esse app te dá um Pokémon baseado na sua personalidade":
 *
 *   - o resultado é estável e reproduzível?
 *   - as perguntas todas contam, ou tem enfeite?
 *   - os eixos medem coisas diferentes entre si?
 *   - o Pokémon entregue de fato reflete quem respondeu? (o teste central)
 *   - todo mundo recebe o mesmo punhado de Pokémon?
 *   - os raros são realmente raros — e ainda assim possíveis?
 *
 * Os limites são folgados em relação ao medido (`pnpm validate` mostra os
 * números atuais) para pegar regressão de verdade sem falhar por ruído.
 */
import { describe, expect, it } from 'vitest'

import { affinityBetween, match, seedFrom, CANDIDATE_POOL } from '@/lib/match/engine'
import { userTraitVector, rawScores, TRAIT_RANGE } from '@/lib/match/calibrate'
import { PREFERENCES, QUESTIONS_PER_TRAIT, QUIZ, QUIZ_BY_TRAIT } from '@/lib/match/quiz'
import { seededRandom } from '@/lib/match/rng'
import { TRAIT_IDS, type TraitId } from '@/lib/match/types'
import { rarityTierOf, percentileRanks } from '@/lib/match/traits'
import {
  ENVIRONMENT_IDS,
  dominantEnvironment,
  habitatAgreement,
} from '@/lib/match/environment'
import {
  POOL,
  monteCarlo,
  monteCarloWithContext,
  normalizedEntropy,
  pearson,
  personaFor,
  randomAnswers,
  speciesCounts,
  traitCorrelations,
} from './helpers'

const N = 4000
const samples = monteCarlo(N)

// ---------------------------------------------------------------------------

describe('pool', () => {
  it('projeta todas as espécies do dataset', () => {
    expect(POOL.length).toBeGreaterThan(1000)
    expect(POOL.every((p) => p.sprite.startsWith('http'))).toBe(true)
  })

  it('mantém cada eixo distribuído por toda a faixa 0..100', () => {
    for (const trait of TRAIT_IDS) {
      const values = POOL.map((p) => p.traits[trait])
      const mean = values.reduce((a, b) => a + b, 0) / values.length

      expect(mean).toBeGreaterThan(45)
      expect(mean).toBeLessThan(55)
      expect(Math.min(...values)).toBeLessThan(2)
      expect(Math.max(...values)).toBeGreaterThan(98)
    }
  })

  it('mede seis coisas diferentes — nenhum par de eixos é redundante', () => {
    for (const a of TRAIT_IDS) {
      for (const b of TRAIT_IDS) {
        if (a === b) continue
        const r = pearson(
          POOL.map((p) => p.traits[a]),
          POOL.map((p) => p.traits[b]),
        )
        // eixos que passassem de |0.75| estariam medindo a mesma coisa duas vezes
        expect(Math.abs(r), `correlação ${a}×${b}`).toBeLessThan(0.75)
      }
    }
  })

  it('classifica raridade em tiers que significam alguma coisa', () => {
    const share = (tier: string) =>
      POOL.filter((p) => p.rarity === tier).length / POOL.length

    // um tier "raro" que cobrisse 40% do pool não informaria nada
    expect(share('raro')).toBeLessThan(0.2)
    expect(share('ultra-raro')).toBeLessThan(0.05)
    expect(share('comum') + share('incomum')).toBeGreaterThan(0.6)

    // e o tier tem que sair dos dados, não de uma lista escrita à mão
    const mewtwo = POOL.find((p) => p.name === 'mewtwo')!
    const caterpie = POOL.find((p) => p.name === 'caterpie')!
    expect(rarityTierOf(mewtwo)).toBe('lendario')
    expect(rarityTierOf(caterpie)).toBe('comum')
  })
})

// ---------------------------------------------------------------------------

describe('questionário', () => {
  it('não tem alternativa decorativa', () => {
    for (const question of QUIZ) {
      for (const option of question.options) {
        const total = Object.values(option.weights).reduce((a, b) => a + Math.abs(b), 0)
        expect(total, `${question.id}/${option.id} não pesa em nada`).toBeGreaterThan(0)
      }
    }
  })

  it('exercita cada eixo nos dois sentidos', () => {
    for (const trait of TRAIT_IDS) {
      const weights = QUIZ.flatMap((q) => q.options.map((o) => o.weights[trait] ?? 0))
      expect(weights.filter((w) => w > 0).length, `${trait} positivo`).toBeGreaterThan(
        2,
      )
      expect(weights.filter((w) => w < 0).length, `${trait} negativo`).toBeGreaterThan(
        1,
      )
      expect(TRAIT_RANGE[trait].max - TRAIT_RANGE[trait].min).toBeGreaterThan(8)
    }
  })

  it('usa ids únicos', () => {
    expect(new Set(QUIZ.map((q) => q.id)).size).toBe(QUIZ.length)
    for (const question of QUIZ) {
      expect(new Set(question.options.map((o) => o.id)).size).toBe(
        question.options.length,
      )
    }
  })

  it('dá a cada eixo o mesmo número de perguntas dedicadas', () => {
    for (const trait of TRAIT_IDS) {
      expect(QUIZ_BY_TRAIT[trait], trait).toHaveLength(QUESTIONS_PER_TRAIT)
      for (const question of QUIZ_BY_TRAIT[trait]) {
        expect(question.trait, question.id).toBe(trait)
      }
    }
    expect(QUIZ).toHaveLength(TRAIT_IDS.length * QUESTIONS_PER_TRAIT)
  })

  it('espalha as alternativas ao longo do eixo medido', () => {
    // a escada +3/+1/-1/-3 é o que faz a pergunta medir intensidade, e não só
    // presença: sem os dois extremos o eixo nunca chega às pontas da régua
    for (const question of QUIZ) {
      const own = question.options.map((o) => o.weights[question.trait] ?? 0)
      expect(own, question.id).toContain(3)
      expect(own, question.id).toContain(1)
      expect(own, question.id).toContain(-1)
      expect(own, question.id).toContain(-3)
    }
  })

  it('oferece em cada pergunta uma saída que não é ponto da escada', () => {
    // a quinta alternativa cobre jeito de viver (ficar em casa, resolver junto,
    // terceirizar) em vez de intensidade — peso zero no eixo medido para não
    // distorcer a régua, e pelo menos dois outros eixos informados
    for (const question of QUIZ) {
      expect(question.options, question.id).toHaveLength(5)

      const alternativas = question.options.filter(
        (o) => (o.weights[question.trait] ?? 0) === 0,
      )
      expect(
        alternativas,
        `${question.id} não tem alternativa fora da escada`,
      ).toHaveLength(1)
      expect(
        Object.keys(alternativas[0].weights).length,
        `${question.id}/${alternativas[0].id} informa poucos eixos`,
      ).toBeGreaterThanOrEqual(2)
    }
  })

  it('não põe duas perguntas do mesmo eixo em sequência', () => {
    for (let i = 1; i < QUIZ.length; i++) {
      expect(QUIZ[i].trait, `posição ${i}`).not.toBe(QUIZ[i - 1].trait)
    }
  })
})

// ---------------------------------------------------------------------------

describe('calibração do usuário', () => {
  it('espalha os usuários pela faixa toda, e não só no meio', () => {
    // sem a calibração por convolução, somar respostas dá uma curva de sino e
    // quase todo mundo cairia perto de 50 — colapsando o matching
    for (const trait of TRAIT_IDS) {
      const values = samples.map((s) => s.result.userTraits[trait])
      const mean = values.reduce((a, b) => a + b, 0) / values.length
      const sd = Math.sqrt(
        values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / values.length,
      )

      expect(Math.abs(mean - 50), `média de ${trait}`).toBeLessThan(4)
      // uma uniforme em 0..100 tem desvio ~28.9; uma sino apertada ficaria bem abaixo
      expect(sd, `desvio de ${trait}`).toBeGreaterThan(24)
    }
  })

  it('não deixa nenhum decil vazio nem inchado', () => {
    for (const trait of TRAIT_IDS) {
      const deciles = new Array(10).fill(0)
      for (const sample of samples) {
        deciles[Math.min(9, Math.floor(sample.result.userTraits[trait] / 10))]++
      }
      for (const [index, count] of deciles.entries()) {
        const share = count / samples.length
        // os pesos são inteiros, então a distribuição tem átomos e nenhum decil
        // sai exatamente em 10% — a folga tolera a granularidade, não o colapso
        expect(share, `${trait} decil ${index}`).toBeGreaterThan(0.03)
        expect(share, `${trait} decil ${index}`).toBeLessThan(0.18)
      }
    }
  })

  it('leva perfis extremos aos extremos da escala', () => {
    for (const trait of TRAIT_IDS) {
      expect(userTraitVector(personaFor(trait, 1))[trait]).toBeGreaterThan(95)
      expect(userTraitVector(personaFor(trait, -1))[trait]).toBeLessThan(5)
    }
  })
})

// ---------------------------------------------------------------------------

describe('determinismo', () => {
  it('devolve sempre o mesmo Pokémon para as mesmas respostas', () => {
    const random = seededRandom('determinismo')
    for (let i = 0; i < 200; i++) {
      const answers = randomAnswers(random)
      const first = match(POOL, answers, { name: 'Ash' })
      const second = match(POOL, answers, { name: 'Ash' })
      const third = match(POOL, { ...answers }, { name: 'Ash' })

      expect(second.pokemon.id).toBe(first.pokemon.id)
      expect(third.pokemon.id).toBe(first.pokemon.id)
      expect(third.affinity).toBe(first.affinity)
    }
  })

  it('não depende da ordem das chaves nas respostas', () => {
    const random = seededRandom('ordem')
    const answers = randomAnswers(random)
    const shuffled = Object.fromEntries(
      Object.entries(answers).sort(([a], [b]) => b.localeCompare(a)),
    )

    expect(seedFrom(shuffled)).toBe(seedFrom(answers))
    expect(match(POOL, shuffled).pokemon.id).toBe(match(POOL, answers).pokemon.id)
  })

  it('não depende da ordem do pool', () => {
    const random = seededRandom('pool-ordem')
    const reversed = [...POOL].reverse()

    for (let i = 0; i < 50; i++) {
      const answers = randomAnswers(random)
      expect(match(reversed, answers).pokemon.id).toBe(match(POOL, answers).pokemon.id)
    }
  })

  it('separa pessoas diferentes com as mesmas respostas pelo nome', () => {
    const answers = randomAnswers(seededRandom('nomes'))
    const nomes = ['Thiago', 'Marina', 'Ash', 'Misty', 'Brock', 'Gary', 'Serena']
    const resultados = new Set(
      nomes.map((name) => match(POOL, answers, { name }).pokemon.id),
    )
    // não precisam ser todos distintos, mas o nome tem que contar para alguma coisa
    expect(resultados.size).toBeGreaterThan(1)
  })
})

// ---------------------------------------------------------------------------

describe('sensibilidade', () => {
  it('faz cada pergunta pesar no resultado', () => {
    const random = seededRandom('sensibilidade-teste')

    for (const question of QUIZ) {
      let changed = 0
      let trials = 0

      for (let i = 0; i < 60; i++) {
        const base = randomAnswers(random)
        const baseId = match(POOL, base).pokemon.id

        for (const option of question.options) {
          if (option.id === base[question.id]) continue
          const variant = { ...base, [question.id]: option.id }
          if (match(POOL, variant).pokemon.id !== baseId) changed++
          trials++
        }
      }

      expect(changed / trials, `pergunta "${question.id}"`).toBeGreaterThan(0.5)
    }
  })

  it('move o vetor do usuário quando a resposta muda', () => {
    const answers = randomAnswers(seededRandom('vetor'))

    for (const question of QUIZ) {
      const before = rawScores(answers)
      const alternative = question.options.find((o) => o.id !== answers[question.id])!
      const after = rawScores({ ...answers, [question.id]: alternative.id })

      expect(
        TRAIT_IDS.some((t) => before[t] !== after[t]),
        `pergunta "${question.id}" não moveu nenhum eixo`,
      ).toBe(true)
    }
  })
})

// ---------------------------------------------------------------------------

describe('validade — o Pokémon reflete quem respondeu', () => {
  it('correlaciona cada eixo do usuário com o mesmo eixo do Pokémon entregue', () => {
    // este é o teste central: se ele cai, o app está sorteando, não casando
    const correlations = traitCorrelations(samples)

    for (const trait of TRAIT_IDS) {
      expect(correlations[trait], `correlação em ${trait}`).toBeGreaterThan(0.6)
    }

    const mean =
      TRAIT_IDS.reduce((acc, t) => acc + correlations[t], 0) / TRAIT_IDS.length
    expect(mean).toBeGreaterThan(0.7)
  })

  it('separa perfis opostos em lados opostos do mesmo eixo', () => {
    // O match ajusta seis eixos ao mesmo tempo, então uma persona extrema num
    // eixo não recebe necessariamente o Pokémon mais extremo daquele eixo — os
    // outros cinco também puxam, e raridade/starterFit tiram peso das pontas
    // (o extremo inferior de `afeto`, por exemplo, é povoado por dark/fighting
    // já evoluídos). O que o motor garante, e o que este teste cobra, é
    // separação direcional forte entre as duas pontas.
    //
    // Sobre VÁRIOS nomes, e não um só: o nome entra na semente do sorteio, então
    // um único match mede a sorte daquele nome, não o motor. Este teste já
    // passava por sorte — com a tabela de raridade anterior, 2 das 96
    // combinações (6 eixos × 2 pontas × 8 nomes) caíam do lado errado, e o
    // nome que o teste usava não era uma delas. A mediana é a propriedade;
    // o sorteio individual tem direito à sua variedade.
    const NOMES = ['', 'Ash', 'Thiago', 'Marina', 'Misty', 'Brock', 'Gary', 'Serena']
    const mediana = (xs: number[]) =>
      [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]

    for (const trait of TRAIT_IDS) {
      const altos = NOMES.map(
        (name) => match(POOL, personaFor(trait, 1), { name }).pokemon.traits[trait],
      )
      const baixos = NOMES.map(
        (name) => match(POOL, personaFor(trait, -1), { name }).pokemon.traits[trait],
      )

      expect(mediana(altos), `${trait} ↑ mediana`).toBeGreaterThan(70)
      expect(mediana(baixos), `${trait} ↓ mediana`).toBeLessThan(40)
      expect(mediana(altos) - mediana(baixos), `separação em ${trait}`).toBeGreaterThan(
        45,
      )

      // e a maioria dos sorteios individuais tem que acompanhar a mediana
      const certos =
        altos.filter((v) => v > 60).length + baixos.filter((v) => v < 50).length
      expect(certos, `${trait} — sorteios do lado certo`).toBeGreaterThan(
        NOMES.length * 2 * 0.7,
      )
    }
  })

  it('nunca entrega um Pokémon mal encaixado', () => {
    const worst = Math.min(...samples.map((s) => s.result.affinity))
    expect(worst).toBeGreaterThan(60)
  })

  it('não entrega um parceiro muito abaixo dos finalistas mostrados na tela', () => {
    // Os finalistas aparecem ao lado do parceiro, com a afinidade de cada um.
    // Se o parceiro ficasse bem abaixo deles, o número da tela pareceria
    // quebrado — foi exatamente o que apareceu em uso real (parceiro 77.0
    // ao lado de um finalista 87.6) e o que motivou baixar TEMPERATURE.
    const gaps = samples.map((sample) => {
      const best = Math.max(
        sample.result.affinity,
        ...sample.result.runnersUp.map((r) => r.affinity),
      )
      return best - sample.result.affinity
    })

    const sorted = [...gaps].sort((a, b) => a - b)
    expect(sorted[Math.floor(gaps.length * 0.5)], 'gap mediano').toBeLessThan(2)
    expect(sorted[Math.floor(gaps.length * 0.9)], 'gap no p90').toBeLessThan(7)
    expect(
      gaps.filter((g) => g > 8).length / gaps.length,
      'fatia de perfis com gap > 8',
    ).toBeLessThan(0.05)
  })

  it('escolhe sempre dentro dos melhores candidatos por afinidade', () => {
    const random = seededRandom('candidatos')

    for (let i = 0; i < 100; i++) {
      const answers = randomAnswers(random)
      const result = match(POOL, answers)

      // sem contexto, `affinity` é a própria personalidade
      const better = POOL.filter(
        (p) => affinityBetween(result.userTraits, p.traits) > result.personality,
      ).length

      expect(better).toBeLessThan(CANDIDATE_POOL)
    }
  })
})

// ---------------------------------------------------------------------------

describe('variedade e raridade', () => {
  const counts = speciesCounts(samples)
  const ranked = [...counts.values()].sort((a, b) => b - a)

  it('espalha o resultado por boa parte da Pokédex', () => {
    expect(counts.size, 'espécies distintas entregues').toBeGreaterThan(350)
    expect(normalizedEntropy([...counts.values()])).toBeGreaterThan(0.85)
  })

  it('não concentra todo mundo no mesmo Pokémon', () => {
    // O limite era 3% e subiu junto com a fatia-alvo de ultra-raro: 10% do
    // resultado divididos entre 12 espécies dá 0.83% cada NA MÉDIA, e a divisão
    // é desigual porque algumas caem em regiões povoadas do espaço de
    // personalidades. Slaking, o mais frequente, ficou em 3.5% aqui (2.1% no
    // fluxo com contexto). É consequência aritmética do alvo, não regressão —
    // o que este teste ainda pega é colapso de verdade.
    expect(ranked[0] / N, 'fatia do mais frequente').toBeLessThan(0.05)
  })

  it('mantém os tiers raros nas fatias-alvo', () => {
    // As fatias são pedido de produto: ultra-raro 10%, lendário 5%, mítico 1%
    // (ver RARITY_WEIGHT). Por isso aqui vai FAIXA e não teto — errar para baixo
    // é regressão do mesmo tamanho que errar para cima, e um teto sozinho
    // deixaria a calibração silenciosamente desandar para zero.
    const fatia = (tier: string) =>
      samples.filter((s) => s.result.pokemon.rarity === tier).length / N

    expect(fatia('ultra-raro'), 'fatia de ultra-raros').toBeGreaterThan(0.06)
    expect(fatia('ultra-raro'), 'fatia de ultra-raros').toBeLessThan(0.15)
    expect(fatia('lendario'), 'fatia de lendários').toBeGreaterThan(0.03)
    expect(fatia('lendario'), 'fatia de lendários').toBeLessThan(0.08)
    expect(fatia('mitico'), 'fatia de míticos').toBeGreaterThan(0.004)
    expect(fatia('mitico'), 'fatia de míticos').toBeLessThan(0.025)
  })

  it('faz raro pra cima acontecer de verdade', () => {
    // a tabela antiga deixava raro+ em 8.8% destas amostras (só personalidade,
    // sem contexto): metade da Pokédex era decorativa. Medido agora: 16.4% aqui
    // e 20.9% no fluxo real, com ambiente e região respondidos
    const raroPraCima =
      samples.filter((s) =>
        ['raro', 'ultra-raro', 'lendario', 'mitico'].includes(s.result.pokemon.rarity),
      ).length / N

    expect(raroPraCima, 'fatia de raro ou melhor').toBeGreaterThan(0.13)
  })

  it('ainda assim deixa qualquer Pokémon alcançável', () => {
    // "pode ser qualquer um": raro tem que ser raro, não impossível.
    // Um lendário chegar entre os finalistas prova que a porta existe.
    const comLendario = samples.filter((s) =>
      s.result.runnersUp.some((r) => r.pokemon.isLegendary || r.pokemon.isMythical),
    ).length

    expect(comLendario).toBeGreaterThan(0)
  })

  it('favorece formas iniciais sem excluir as evoluídas', () => {
    const stages = samples.map((s) => s.result.pokemon.stage)
    const base = stages.filter((s) => s === 0).length / N
    const finais = stages.filter((s) => s >= 2).length / N

    expect(base, 'fatia de formas base').toBeGreaterThan(0.5)
    expect(finais, 'fatia de evoluções finais').toBeGreaterThan(0.005)
  })
})

// ---------------------------------------------------------------------------

describe('afinidade', () => {
  it('dá 100 para vetores idênticos e 0 para opostos', () => {
    const meio = Object.fromEntries(TRAIT_IDS.map((t) => [t, 50])) as Record<
      TraitId,
      number
    >
    const zero = Object.fromEntries(TRAIT_IDS.map((t) => [t, 0])) as Record<
      TraitId,
      number
    >
    const cem = Object.fromEntries(TRAIT_IDS.map((t) => [t, 100])) as Record<
      TraitId,
      number
    >

    expect(affinityBetween(meio, meio)).toBe(100)
    expect(affinityBetween(zero, cem)).toBe(0)
    expect(affinityBetween(zero, zero)).toBe(100)
  })

  it('cai conforme a distância cresce', () => {
    const user = Object.fromEntries(TRAIT_IDS.map((t) => [t, 80])) as Record<
      TraitId,
      number
    >
    const perto = { ...user, coragem: 75 }
    const longe = { ...user, coragem: 20 }

    expect(affinityBetween(user, perto)).toBeGreaterThan(affinityBetween(user, longe))
  })
})

// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------

describe('ambiente', () => {
  it('deriva ambiente para toda espécie, e não só para quem tem habitat', () => {
    // 62% do pool vem com habitat null na PokéAPI — as gerações 4 a 9 inteiras.
    // Se o ambiente dependesse só desse campo, o filtro entregaria apenas
    // Pokémon antigos.
    const semHabitat = POOL.filter((p) => !p.habitat)
    expect(semHabitat.length).toBeGreaterThan(500)

    for (const pokemon of POOL) {
      const norma = Math.hypot(...ENVIRONMENT_IDS.map((id) => pokemon.environment[id]))
      expect(norma, `${pokemon.name} sem ambiente`).toBeGreaterThan(0.9)
    }
  })

  it('acerta o habitat declarado bem acima do acaso', () => {
    // única evidência disponível de que o ambiente inferido para as outras
    // 639 espécies não é invenção
    const resultado = habitatAgreement(POOL)

    expect(resultado.total).toBeGreaterThan(300)
    expect(resultado.top1, 'acerto top-1').toBeGreaterThan(0.4)
    expect(resultado.top2, 'acerto top-2').toBeGreaterThan(0.65)
    // tem que bater com folga o chute de sempre responder o habitat mais comum
    expect(resultado.top1).toBeGreaterThan(resultado.majorityBaseline * 1.8)
  })

  it('não tem alternativa de preferência sem peso de ambiente', () => {
    for (const question of PREFERENCES) {
      for (const option of question.options) {
        const total = Object.values(option.environment).reduce((a, b) => a + b, 0)
        expect(total, `${question.id}/${option.id}`).toBeGreaterThan(0)
      }
    }
  })
})

describe('contexto — ambiente e região', () => {
  it('fica desligado quando nada é informado', () => {
    const result = match(POOL, randomAnswers(seededRandom('sem-contexto')))

    expect(result.context).toBeNull()
    expect(result.environmentMatch).toBeNull()
    expect(result.regionMatch).toBeNull()
    // sem contexto a compatibilidade é a própria personalidade
    expect(result.affinity).toBe(result.personality)
  })

  it('empurra forte para a região escolhida, sem virar filtro', () => {
    for (const gen of [1, 4, 9]) {
      const samples = monteCarloWithContext(600, `regiao-${gen}`, gen)
      const entregues =
        samples.filter((s) => s.result.pokemon.generation === gen).length /
        samples.length
      const noPool = POOL.filter((p) => p.generation === gen).length / POOL.length

      expect(entregues, `região ${gen}`).toBeGreaterThan(noPool * 3)
      // e continua sendo preferência, não trava: alguém de fora ainda passa
      expect(entregues, `região ${gen} virou filtro`).toBeLessThan(0.98)
    }
  })

  it('entrega o ambiente que a pessoa escolheu', () => {
    const cenarios = [
      { casa: 'agua', lazer: 'praia', alvo: 'mar' },
      { casa: 'ar', lazer: 'velocidade', alvo: 'ceu' },
      { casa: 'mata', lazer: 'trilha', alvo: 'floresta' },
    ] as const

    for (const { casa, lazer, alvo } of cenarios) {
      const random = seededRandom(`ambiente-${alvo}`)
      let acertos = 0
      const total = 400

      for (let i = 0; i < total; i++) {
        const answers = { ...randomAnswers(random), casa, lazer }
        const result = match(POOL, answers)
        if (dominantEnvironment(result.pokemon.environment) === alvo) acertos++
      }

      const noPool =
        POOL.filter((p) => dominantEnvironment(p.environment) === alvo).length /
        POOL.length

      expect(acertos / total, `ambiente ${alvo}`).toBeGreaterThan(noPool * 2.5)
    }
  })

  it('não destrói o casamento de personalidade', () => {
    // o contexto vale 30% do score; se derrubasse a correlação de personalidade
    // para perto de zero, o app teria virado um filtro de bioma com enfeite
    const samples = monteCarloWithContext(2000)
    const correlations = traitCorrelations(samples)

    for (const trait of TRAIT_IDS) {
      expect(correlations[trait], `correlação em ${trait}`).toBeGreaterThan(0.6)
    }

    const mean =
      TRAIT_IDS.reduce((acc, t) => acc + correlations[t], 0) / TRAIT_IDS.length
    expect(mean).toBeGreaterThan(0.7)
  })

  it('mantém a variedade com o contexto ligado', () => {
    const samples = monteCarloWithContext(2000)
    expect(speciesCounts(samples).size).toBeGreaterThan(250)
  })
})

// ---------------------------------------------------------------------------

describe('percentileRanks', () => {
  it('mapeia para 0..1 preservando a ordem', () => {
    expect(percentileRanks([10, 20, 30])).toEqual([0, 0.5, 1])
  })

  it('resolve empates pela média', () => {
    expect(percentileRanks([5, 5, 9])).toEqual([0.25, 0.25, 1])
  })

  it('aguenta casos degenerados', () => {
    expect(percentileRanks([])).toEqual([])
    expect(percentileRanks([7])).toEqual([0.5])
  })
})
