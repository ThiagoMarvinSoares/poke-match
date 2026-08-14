/**
 * O questionário e o mapa resposta → traço.
 *
 * Os pesos são inteiros de propósito: com suporte discreto e pequeno, a
 * distribuição exata da pontuação de cada eixo sai por programação dinâmica
 * (ver calibrate.ts), sem precisar estimar nada por simulação.
 *
 * Regra de projeto: nenhuma alternativa pode ter vetor de peso vazio. Uma
 * alternativa neutra é uma pergunta que não pergunta nada, e a suíte de
 * validação falha se aparecer uma.
 */
import { emptyEnvironment, type EnvironmentVector } from './environment'
import type { TraitId } from './types'

export type QuizOption = {
  id: string
  label: string
  icon: string
  weights: Partial<Record<TraitId, number>>
}

export type QuizQuestion = {
  id: string
  prompt: string
  options: QuizOption[]
}

/** Respostas do usuário: id da pergunta → id da alternativa. */
export type Answers = Record<string, string>

export const QUIZ: QuizQuestion[] = [
  {
    id: 'sabado',
    prompt: 'Sábado de manhã, zero compromisso. Você faz o quê?',
    options: [
      {
        id: 'rua',
        label: 'Já tô na rua antes das 7, sem plano nenhum',
        icon: '🌅',
        weights: { energia: 3, curiosidade: 3, disciplina: -1 },
      },
      {
        id: 'cafe',
        label: 'Café demorado, um livro, silêncio',
        icon: '☕',
        weights: { intelecto: 2, disciplina: 1, energia: -3, afeto: -1 },
      },
      {
        id: 'galera',
        label: 'Chamo a galera e a gente improvisa alguma coisa',
        icon: '🎉',
        weights: { afeto: 3, energia: 2, curiosidade: 1 },
      },
      {
        id: 'projeto',
        label: 'Tem um projeto parado que precisa andar',
        icon: '🛠️',
        weights: { disciplina: 3, intelecto: 2, energia: 1 },
      },
    ],
  },
  {
    id: 'problema',
    prompt: 'Cai no seu colo um problema grande e feio. Primeira reação:',
    options: [
      {
        id: 'peito',
        label: 'Peito aberto — deixa comigo',
        icon: '💥',
        weights: { coragem: 3, energia: 2, intelecto: -1 },
      },
      {
        id: 'planilha',
        label: 'Abro uma planilha e mapeio tudo antes de encostar',
        icon: '📊',
        weights: { intelecto: 3, disciplina: 2, coragem: -1 },
      },
      {
        id: 'juntos',
        label: 'Chamo quem entende e a gente resolve junto',
        icon: '🤝',
        weights: { afeto: 3, intelecto: 1, coragem: -1 },
      },
      {
        id: 'decanta',
        label: 'Respiro, deixo decantar, ataco amanhã com a cabeça fria',
        icon: '🧊',
        weights: { disciplina: 2, intelecto: 1, energia: -2 },
      },
    ],
  },
  {
    id: 'medo',
    prompt: 'O que mais te assusta, de verdade?',
    options: [
      {
        id: 'parado',
        label: 'Ficar parado no mesmo lugar a vida inteira',
        icon: '⛓️',
        weights: { curiosidade: 3, energia: 2, disciplina: -2 },
      },
      {
        id: 'decepcionar',
        label: 'Decepcionar quem confia em mim',
        icon: '💔',
        weights: { afeto: 3, disciplina: 2, coragem: -1 },
      },
      {
        id: 'controle',
        label: 'Perder o controle da situação',
        icon: '🎛️',
        weights: { disciplina: 3, intelecto: 2, curiosidade: -2 },
      },
      {
        id: 'nada',
        label: 'Sinceramente? Pouca coisa',
        icon: '😤',
        weights: { coragem: 3, disciplina: -1, afeto: -1 },
      },
    ],
  },
  {
    id: 'lugar',
    prompt: 'Podia morar em qualquer lugar. Escolhe:',
    options: [
      {
        id: 'montanha',
        label: 'Uma cabana na montanha, longe de tudo',
        icon: '🏔️',
        weights: { coragem: 2, disciplina: 2, afeto: -2, curiosidade: 1 },
      },
      {
        id: 'centro',
        label: 'Apartamento no centro, com tudo a pé',
        icon: '🏙️',
        weights: { afeto: 2, energia: 2, intelecto: 1, curiosidade: -1 },
      },
      {
        id: 'praia',
        label: 'Casa de praia, pé na areia',
        icon: '🏖️',
        weights: { afeto: 2, curiosidade: 2, energia: -1 },
      },
      {
        id: 'mochila',
        label: 'Sem endereço fixo, mochila nas costas',
        icon: '🎒',
        weights: { curiosidade: 3, energia: 2, disciplina: -3 },
      },
    ],
  },
  {
    id: 'jogo',
    prompt: 'Num jogo novo, você é o tipo que:',
    options: [
      {
        id: 'cima',
        label: 'Vai pra cima e aprende apanhando',
        icon: '⚔️',
        weights: { coragem: 3, energia: 2, intelecto: -2 },
      },
      {
        id: 'build',
        label: 'Lê tudo antes e monta o build ótimo',
        icon: '📖',
        weights: { intelecto: 3, disciplina: 2, energia: -1 },
      },
      {
        id: 'suporte',
        label: 'Fica no suporte, segurando o time',
        icon: '🛡️',
        weights: { afeto: 3, disciplina: 2, coragem: -2 },
      },
      {
        id: 'mapa',
        label: 'Explora cada canto do mapa antes da missão',
        icon: '🗺️',
        weights: { curiosidade: 3, intelecto: 1, energia: -1 },
      },
    ],
  },
  {
    id: 'discordancia',
    prompt: 'Alguém discorda de você na frente dos outros. Você:',
    options: [
      {
        id: 'rebate',
        label: 'Rebato na hora',
        icon: '🗣️',
        weights: { coragem: 3, afeto: -2, energia: 1 },
      },
      {
        id: 'escuta',
        label: 'Escuto, e mudo de ideia se fizer sentido',
        icon: '👂',
        weights: { intelecto: 2, afeto: 2, coragem: -1 },
      },
      {
        id: 'depois',
        label: 'Guardo, e volto depois com o argumento redondo',
        icon: '🎯',
        weights: { intelecto: 2, disciplina: 2, energia: -1 },
      },
      {
        id: 'passa',
        label: 'Deixo passar, não vale o desgaste',
        icon: '🕊️',
        weights: { afeto: 1, disciplina: 1, coragem: -2, energia: -2 },
      },
    ],
  },
  {
    id: 'rotina',
    prompt: 'Sua relação com rotina:',
    options: [
      {
        id: 'segura',
        label: 'Rotina é o que me mantém de pé',
        icon: '⚓',
        weights: { disciplina: 3, curiosidade: -2, energia: -1 },
      },
      {
        id: 'quebra',
        label: 'Tenho uma, mas quebro toda semana',
        icon: '🔁',
        weights: { disciplina: -1, curiosidade: 2, energia: 1 },
      },
      {
        id: 'sufoca',
        label: 'Rotina me sufoca',
        icon: '🌪️',
        weights: { disciplina: -3, curiosidade: 3, energia: 2 },
      },
      {
        id: 'fase',
        label: 'Depende muito da fase que eu tô',
        icon: '🌗',
        weights: { intelecto: 1, afeto: 1, disciplina: -1 },
      },
    ],
  },
  {
    id: 'ligacao',
    prompt: 'Um amigo liga chorando às 2 da manhã. Você:',
    options: [
      {
        id: 'fico',
        label: 'Atendo e fico o tempo que for preciso',
        icon: '🌙',
        weights: { afeto: 3, disciplina: 1, energia: -1 },
      },
      {
        id: 'resolve',
        label: 'Atendo e já começo a resolver o problema dele',
        icon: '🔧',
        weights: { afeto: 2, intelecto: 2, coragem: 1 },
      },
      {
        id: 'manha',
        label: 'Atendo rapidinho e ligo de manhã com calma',
        icon: '⏰',
        weights: { disciplina: 2, intelecto: 1, afeto: 1 },
      },
      {
        id: 'mudo',
        label: 'Sendo honesto, meu celular tá no mudo',
        icon: '🔇',
        weights: { afeto: -3, disciplina: 1, energia: -1 },
      },
    ],
  },
  {
    id: 'motor',
    prompt: 'No fundo, o que te move é:',
    options: [
      {
        id: 'vencer',
        label: 'Vencer',
        icon: '🏆',
        weights: { coragem: 3, disciplina: 1, afeto: -2 },
      },
      {
        id: 'entender',
        label: 'Entender',
        icon: '🔬',
        weights: { intelecto: 3, curiosidade: 2, energia: -1 },
      },
      {
        id: 'cuidar',
        label: 'Cuidar',
        icon: '🫂',
        weights: { afeto: 3, disciplina: 1, coragem: -1 },
      },
      {
        id: 'descobrir',
        label: 'Descobrir',
        icon: '🧭',
        weights: { curiosidade: 3, energia: 2, disciplina: -1 },
      },
    ],
  },
  {
    id: 'ritmo',
    prompt: 'Seu ritmo natural é:',
    options: [
      {
        id: 'explosivo',
        label: 'Explosivo — surto de energia e depois apago',
        icon: '⚡',
        weights: { energia: 3, disciplina: -2, coragem: 1 },
      },
      {
        id: 'constante',
        label: 'Constante, todo dia um pouquinho',
        icon: '🐢',
        weights: { disciplina: 3, energia: 1, intelecto: 1 },
      },
      {
        id: 'profundo',
        label: 'Lento e profundo, uma coisa de cada vez',
        icon: '🌊',
        weights: { energia: -3, intelecto: 2, disciplina: 1 },
      },
      {
        id: 'caotico',
        label: 'Caótico, e tá tudo bem',
        icon: '🎲',
        weights: { disciplina: -3, curiosidade: 2, energia: 2 },
      },
    ],
  },
  {
    id: 'viagem',
    prompt: 'Numa viagem em grupo, você é:',
    options: [
      {
        id: 'roteiro',
        label: 'Quem monta o roteiro',
        icon: '📋',
        weights: { disciplina: 3, intelecto: 2, curiosidade: -1 },
      },
      {
        id: 'desvio',
        label: 'Quem topa qualquer desvio',
        icon: '🛣️',
        weights: { curiosidade: 3, energia: 2, disciplina: -2 },
      },
      {
        id: 'cuida',
        label: 'Quem cuida pra ninguém ficar pra trás',
        icon: '🧡',
        weights: { afeto: 3, disciplina: 1, coragem: -1 },
      },
      {
        id: 'some',
        label: 'Quem some e vai explorar sozinho',
        icon: '👻',
        weights: { curiosidade: 2, afeto: -3, coragem: 2 },
      },
    ],
  },
  {
    id: 'lembranca',
    prompt: 'Como você quer ser lembrado?',
    options: [
      {
        id: 'corajoso',
        label: 'Como alguém corajoso',
        icon: '🔥',
        weights: { coragem: 3, energia: 1 },
      },
      {
        id: 'confiavel',
        label: 'Como alguém em quem dava pra confiar',
        icon: '🗿',
        weights: { disciplina: 3, afeto: 2 },
      },
      {
        id: 'presente',
        label: 'Como alguém que estava sempre por perto',
        icon: '✨',
        weights: { afeto: 3, intelecto: 1, curiosidade: 1 },
      },
      {
        id: 'mundo',
        label: 'Como alguém que viu o mundo',
        icon: '🌍',
        weights: { curiosidade: 3, energia: 1, disciplina: -1 },
      },
    ],
  },
]

export const QUIZ_BY_ID = Object.fromEntries(QUIZ.map((q) => [q.id, q]))

/** Verifica se todas as perguntas de personalidade foram respondidas. */
export function isComplete(answers: Answers): boolean {
  return QUIZ.every((q) => q.options.some((o) => o.id === answers[q.id]))
}

// ---------------------------------------------------------------- preferências

/**
 * O segundo bloco de perguntas: onde a pessoa gosta de estar.
 *
 * Ficam separadas do QUIZ de propósito. As perguntas acima alimentam os seis
 * eixos de personalidade e passam pela calibração por convolução; estas
 * alimentam o vetor de ambiente, que é um canal independente do match. Misturar
 * os dois quebraria a calibração exata dos eixos.
 */
export type PreferenceOption = {
  id: string
  label: string
  icon: string
  environment: Partial<EnvironmentVector>
}

export type PreferenceQuestion = {
  id: string
  prompt: string
  options: PreferenceOption[]
}

export const PREFERENCES: PreferenceQuestion[] = [
  {
    id: 'casa',
    prompt: 'Onde você se sentiria mais em casa?',
    options: [
      {
        id: 'montanha',
        label: 'No alto de uma montanha, com vista pra tudo',
        icon: '🏔️',
        environment: { montanha: 1, ceu: 0.35 },
      },
      {
        id: 'mata',
        label: 'Numa clareira no meio da mata',
        icon: '🌳',
        environment: { floresta: 1, campo: 0.35 },
      },
      {
        id: 'agua',
        label: 'Com os pés dentro da água',
        icon: '🌊',
        environment: { mar: 1 },
      },
      {
        id: 'cidade',
        label: 'No meio da cidade, com tudo acontecendo',
        icon: '🏙️',
        environment: { cidade: 1, campo: 0.2 },
      },
      {
        id: 'toca',
        label: 'Num canto fechado e silencioso',
        icon: '🕳️',
        environment: { caverna: 1 },
      },
      {
        id: 'ar',
        label: 'Em qualquer lugar, desde que seja voando',
        icon: '☁️',
        environment: { ceu: 1, montanha: 0.3 },
      },
    ],
  },
  {
    id: 'lazer',
    prompt: 'O que te tira de casa num fim de semana?',
    options: [
      {
        id: 'velocidade',
        label: 'Velocidade — carro, moto, avião',
        icon: '🏎️',
        environment: { ceu: 0.85, cidade: 0.45, campo: 0.2 },
      },
      {
        id: 'trilha',
        label: 'Trilha, escalada, mato fechado',
        icon: '🥾',
        environment: { montanha: 0.85, floresta: 0.6 },
      },
      {
        id: 'praia',
        label: 'Água — praia, mergulho, pescaria',
        icon: '🤿',
        environment: { mar: 1 },
      },
      {
        id: 'rua',
        label: 'Rua — bar, show, gente',
        icon: '🎪',
        environment: { cidade: 0.9, campo: 0.3 },
      },
      {
        id: 'casa',
        label: 'Nada disso, fico em casa mesmo',
        icon: '🎧',
        environment: { caverna: 0.6, cidade: 0.5, floresta: 0.25 },
      },
    ],
  },
]

/**
 * Todas as perguntas na ordem em que o quiz as apresenta. A UI só precisa de
 * id/rótulo/ícone, então as duas famílias entram na mesma lista.
 */
export type AnyQuestion = {
  id: string
  prompt: string
  options: { id: string; label: string; icon: string }[]
}

export const ALL_QUESTIONS: AnyQuestion[] = [...QUIZ, ...PREFERENCES]

/** Verifica se as perguntas de ambiente foram respondidas. */
export function arePreferencesComplete(answers: Answers): boolean {
  return PREFERENCES.every((q) => q.options.some((o) => o.id === answers[q.id]))
}

/**
 * Vetor de ambiente preferido do usuário. Devolve `null` quando nenhuma
 * preferência foi marcada — nesse caso o match roda só com personalidade.
 */
export function userEnvironment(answers: Answers): EnvironmentVector | null {
  const vector = emptyEnvironment()
  let answered = false

  for (const question of PREFERENCES) {
    const chosen = question.options.find((o) => o.id === answers[question.id])
    if (!chosen) continue
    answered = true
    for (const [environment, weight] of Object.entries(chosen.environment)) {
      vector[environment as keyof EnvironmentVector] += weight
    }
  }

  return answered ? vector : null
}
