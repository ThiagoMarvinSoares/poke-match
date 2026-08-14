/**
 * O questionário e o mapa resposta → traço.
 *
 * Desenho: cada eixo tem CINCO perguntas dedicadas, e cada pergunta mede UM eixo
 * com quatro alternativas espalhadas ao longo dele (+3, +1, -1, -3). Cinco
 * leituras independentes por eixo em vez de uma, que é o que dá assertividade:
 * uma resposta atípica não desloca mais o eixo inteiro.
 *
 * A quinta alternativa de cada pergunta é outra coisa: peso ZERO no eixo medido
 * e dois pesos secundários. Ela existe porque a escada acima cobre intensidade,
 * não jeito de viver — quem fica em casa, quem resolve junto com alguém, quem
 * terceiriza ou quem simplesmente não participa não estava em lugar nenhum, e
 * essas pessoas eram obrigadas a escolher uma resposta que não era a delas. Com
 * peso zero no eixo, ela não distorce a régua: informa os outros eixos.
 *
 * As alternativas da escada também carregam pesos secundários pequenos (±1),
 * porque escolha humana não é diagonal — quem abre a porta sem placa é curioso E
 * corajoso. Além de deixar as perguntas naturais, esses pesos quebram os átomos
 * da distribuição, e a calibração por percentil fica com degraus finos.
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
import { TRAIT_IDS, type TraitId } from './types'

export type QuizOption = {
  id: string
  label: string
  icon: string
  weights: Partial<Record<TraitId, number>>
}

export type QuizQuestion = {
  id: string
  /** O eixo que esta pergunta existe para medir. */
  trait: TraitId
  prompt: string
  options: QuizOption[]
}

/** Respostas do usuário: id da pergunta → id da alternativa. */
export type Answers = Record<string, string>

/** Quantas perguntas cada eixo tem. A suíte de validação cobra este número. */
export const QUESTIONS_PER_TRAIT = 5

// --------------------------------------------------------------- coragem
// Cauteloso ↔ Destemido: o que a pessoa faz diante do que assusta.

const CORAGEM: QuizQuestion[] = [
  {
    id: 'coragem-palco',
    trait: 'coragem',
    prompt: 'Te empurram pro palco pra falar cinco minutos. Agora, sem preparo.',
    options: [
      {
        id: 'subo',
        label: 'Subo, improviso e me divirto',
        icon: '🎤',
        weights: { coragem: 3, energia: 1 },
      },
      {
        id: 'preparo',
        label: 'Só se me derem meia hora pra montar o que falar',
        icon: '📝',
        weights: { coragem: -1, intelecto: 1, disciplina: 1 },
      },
      {
        id: 'tremendo',
        label: 'Subo com o coração na boca, mas subo',
        icon: '😮‍💨',
        weights: { coragem: 1, disciplina: 1 },
      },
      {
        id: 'passo',
        label: 'Passo a vez, sem chance',
        icon: '🙈',
        weights: { coragem: -3, energia: -1 },
      },
      {
        id: 'acompanhado',
        label: 'Subo se for junto com alguém',
        icon: '👥',
        weights: { afeto: 2, energia: 1 },
      },
    ],
  },
  {
    id: 'coragem-barulho',
    trait: 'coragem',
    prompt: 'Barulho estranho na casa, três da manhã.',
    options: [
      {
        id: 'acordo',
        label: 'Acordo alguém pra ir olhar comigo',
        icon: '🫂',
        weights: { coragem: -1, afeto: 1 },
      },
      {
        id: 'vou-ver',
        label: 'Levanto e vou ver o que é',
        icon: '🔦',
        weights: { coragem: 3, energia: 1 },
      },
      {
        id: 'cobertas',
        label: 'Cobertas até o queixo e finjo que não ouvi',
        icon: '🛏️',
        weights: { coragem: -3, energia: -1 },
      },
      {
        id: 'luz',
        label: 'Acendo tudo e espero o barulho de novo',
        icon: '💡',
        weights: { coragem: 1, intelecto: 1 },
      },
      {
        id: 'porteiro',
        label: 'Ligo pro porteiro, pro vizinho, pra quem for',
        icon: '📞',
        weights: { afeto: 1, intelecto: 2 },
      },
    ],
  },
  {
    id: 'coragem-ponte',
    trait: 'coragem',
    prompt: 'A trilha que você quer segue do outro lado de uma ponte de corda.',
    options: [
      {
        id: 'devagar',
        label: 'Atravesso devagar, agarrado nas cordas',
        icon: '🪢',
        weights: { coragem: 1, disciplina: 1 },
      },
      {
        id: 'desisto',
        label: 'Fica pra próxima. Volto',
        icon: '🔙',
        weights: { coragem: -3, curiosidade: -1 },
      },
      {
        id: 'corro',
        label: 'Atravesso rápido, sem olhar pra baixo',
        icon: '🏃',
        weights: { coragem: 3, energia: 1 },
      },
      {
        id: 'outro-caminho',
        label: 'Procuro outro caminho, mesmo que dobre o tempo',
        icon: '🗺️',
        weights: { coragem: -1, intelecto: 1, curiosidade: 1 },
      },
      {
        id: 'nao-e-pra-mim',
        label: 'Trilha nenhuma me tira de casa',
        icon: '🏡',
        weights: { curiosidade: -2, energia: -1 },
      },
    ],
  },
  {
    id: 'coragem-noticia',
    trait: 'coragem',
    prompt: 'Você tem que dar uma notícia ruim pra quem vai reagir mal.',
    options: [
      {
        id: 'ensaio',
        label: 'Ensaio por dias antes de abrir a boca',
        icon: '🎭',
        weights: { coragem: -1, intelecto: 1, disciplina: 1 },
      },
      {
        id: 'olho',
        label: 'Falo hoje, olho no olho',
        icon: '👁️',
        weights: { coragem: 3, afeto: 1 },
      },
      {
        id: 'mensagem',
        label: 'Falo hoje, mas por mensagem',
        icon: '📱',
        weights: { coragem: 1, afeto: -1 },
      },
      {
        id: 'outra-pessoa',
        label: 'Dou um jeito de outra pessoa contar',
        icon: '🙃',
        weights: { coragem: -3, afeto: -1 },
      },
      {
        id: 'com-alguem',
        label: 'Falo eu, mas com alguém de confiança do meu lado',
        icon: '🤝',
        weights: { afeto: 2, disciplina: 1 },
      },
    ],
  },
  {
    id: 'coragem-aposta',
    trait: 'coragem',
    prompt: 'Chance única: 50% de dobrar o que você tem, 50% de perder tudo.',
    options: [
      {
        id: 'vou',
        label: 'Vou. Dá pra recomeçar',
        icon: '🎲',
        weights: { coragem: 3, disciplina: -1 },
      },
      {
        id: 'nem-penso',
        label: 'Nem passa pela minha cabeça',
        icon: '🧱',
        weights: { coragem: -3, curiosidade: -1 },
      },
      {
        id: 'parte',
        label: 'Aposto uma parte, o resto fica quieto',
        icon: '🧮',
        weights: { coragem: 1, intelecto: 1 },
      },
      {
        id: 'nao',
        label: 'Não. Prefiro o que já é meu',
        icon: '🚪',
        weights: { coragem: -1, disciplina: 1 },
      },
      {
        id: 'depende',
        label: 'Depende de quanto eu tenho a perder — faço a conta primeiro',
        icon: '📐',
        weights: { intelecto: 2, disciplina: 1 },
      },
    ],
  },
]

// ------------------------------------------------------------ disciplina
// Espontâneo ↔ Constante: aguentar firme e manter o combinado.

const DISCIPLINA: QuizQuestion[] = [
  {
    id: 'disciplina-alarme',
    trait: 'disciplina',
    prompt: 'O despertador toca. O que acontece nos dez minutos seguintes?',
    options: [
      {
        id: 'soneca',
        label: 'Uma soneca de cinco minutos, aí levanto',
        icon: '😴',
        weights: { disciplina: 1 },
      },
      {
        id: 'pe-no-chao',
        label: 'Pé no chão no primeiro toque',
        icon: '⏰',
        weights: { disciplina: 3, energia: 1 },
      },
      {
        id: 'desligo',
        label: 'Desligo dormindo e acordo atrasado',
        icon: '🛌',
        weights: { disciplina: -3, energia: -1 },
      },
      {
        id: 'varias',
        label: 'Umas cinco sonecas, no mínimo',
        icon: '🔁',
        weights: { disciplina: -1, energia: -1 },
      },
      {
        id: 'me-acordam',
        label: 'Não uso despertador: alguém (ou o cachorro) me acorda',
        icon: '🐕',
        weights: { afeto: 2, energia: -1 },
      },
    ],
  },
  {
    id: 'disciplina-comeco',
    trait: 'disciplina',
    prompt: 'Você começa uma coisa nova — academia, curso, dieta. Como termina?',
    options: [
      {
        id: 'meses',
        label: 'Meses depois eu ainda tô lá',
        icon: '🏋️',
        weights: { disciplina: 3 },
      },
      {
        id: 'dias',
        label: 'Três dias de empolgação e pronto',
        icon: '🌪️',
        weights: { disciplina: -1, energia: 1 },
      },
      {
        id: 'semanas',
        label: 'Duas, três semanas boas, depois afrouxa',
        icon: '📅',
        weights: { disciplina: 1 },
      },
      {
        id: 'nem-comeco',
        label: 'Compro tudo e nunca começo',
        icon: '🫥',
        weights: { disciplina: -3, curiosidade: 1 },
      },
      {
        id: 'acompanhado',
        label: 'Se tiver alguém indo comigo, eu vou até o fim',
        icon: '🤝',
        weights: { afeto: 2, energia: 1 },
      },
    ],
  },
  {
    id: 'disciplina-louca',
    trait: 'disciplina',
    prompt: 'A louça do almoço está na pia.',
    options: [
      {
        id: 'amanha',
        label: 'Amanhã eu vejo',
        icon: '☀️',
        weights: { disciplina: -1, energia: -1 },
      },
      {
        id: 'na-hora',
        label: 'Lavo na hora, sempre',
        icon: '🧽',
        weights: { disciplina: 3 },
      },
      {
        id: 'acumula',
        label: 'Acumula até não ter mais prato limpo',
        icon: '🗻',
        weights: { disciplina: -3, afeto: -1 },
      },
      {
        id: 'antes-de-dormir',
        label: 'Antes de dormir a cozinha tá limpa',
        icon: '🌙',
        weights: { disciplina: 1 },
      },
      {
        id: 'dividido',
        label: 'Em casa a gente divide — hoje não é a minha vez',
        icon: '🧑‍🤝‍🧑',
        weights: { afeto: 2, intelecto: 1 },
      },
    ],
  },
  {
    id: 'disciplina-prazo',
    trait: 'disciplina',
    prompt: 'Um prazo de duas semanas. Você entrega:',
    options: [
      {
        id: 'antes',
        label: 'Dois dias antes, já revisado',
        icon: '✅',
        weights: { disciplina: 3, intelecto: 1 },
      },
      {
        id: 'ultima-hora',
        label: 'Na última hora, no susto',
        icon: '⏳',
        weights: { disciplina: -1, energia: 1 },
      },
      {
        id: 'no-dia',
        label: 'No dia, no fim da tarde',
        icon: '📮',
        weights: { disciplina: 1 },
      },
      {
        id: 'mais-prazo',
        label: 'Pedindo mais três dias',
        icon: '🙏',
        weights: { disciplina: -3, intelecto: -1 },
      },
      {
        id: 'em-partes',
        label: 'Em pedaços, conforme cada parte fica pronta',
        icon: '🧩',
        weights: { intelecto: 2, afeto: 1 },
      },
    ],
  },
  {
    id: 'disciplina-plano',
    trait: 'disciplina',
    prompt: 'O dia estava todo planejado e desandou na primeira hora.',
    options: [
      {
        id: 'improviso',
        label: 'Solto o plano e improviso o resto do dia',
        icon: '🎏',
        weights: { disciplina: -1, curiosidade: 1 },
      },
      {
        id: 'refaco',
        label: 'Refaço a lista e sigo o que sobrou',
        icon: '🧾',
        weights: { disciplina: 3, intelecto: 1 },
      },
      {
        id: 'sem-plano',
        label: 'Plano? Eu nunca tive um',
        icon: '🌀',
        weights: { disciplina: -3, curiosidade: 1 },
      },
      {
        id: 'adapto',
        label: 'Adapto o essencial e deixo o resto pra depois',
        icon: '🔧',
        weights: { disciplina: 1, intelecto: 1 },
      },
      {
        id: 'irritado',
        label: 'Fico irritado, e sobra pra quem estiver por perto',
        icon: '😤',
        weights: { energia: 1, afeto: -2 },
      },
    ],
  },
]

// --------------------------------------------------------------- energia
// Tranquilo ↔ Elétrico: o ritmo em que a pessoa prefere viver.

const ENERGIA: QuizQuestion[] = [
  {
    id: 'energia-tarde',
    trait: 'energia',
    prompt: 'Três da tarde de um dia comum. Seu corpo tá:',
    options: [
      {
        id: 'a-mil',
        label: 'A mil — preciso me mexer',
        icon: '⚡',
        weights: { energia: 3, curiosidade: 1 },
      },
      {
        id: 'arrastando',
        label: 'Arrastando',
        icon: '🐌',
        weights: { energia: -1 },
      },
      {
        id: 'no-ritmo',
        label: 'Bem, no ritmo',
        icon: '🙂',
        weights: { energia: 1, disciplina: 1 },
      },
      {
        id: 'sofa',
        label: 'Pedindo sofá',
        icon: '🛋️',
        weights: { energia: -3, disciplina: -1 },
      },
      {
        id: 'depende-do-sono',
        label: 'Depende inteiramente de quanto eu dormi',
        icon: '😪',
        weights: { disciplina: -2, intelecto: 1 },
      },
    ],
  },
  {
    id: 'energia-festa',
    trait: 'energia',
    prompt: 'A festa esvazia às duas da manhã. E você?',
    options: [
      {
        id: 'antes',
        label: 'Já tinha saído antes da meia-noite',
        icon: '🚗',
        weights: { energia: -1, disciplina: 1 },
      },
      {
        id: 'after',
        label: 'Puxo o after e vejo o sol nascer',
        icon: '🌃',
        weights: { energia: 3, curiosidade: 1 },
      },
      {
        id: 'nao-fui',
        label: 'Eu não fui — tava em casa, e tava ótimo',
        icon: '🏡',
        weights: { energia: -3, afeto: -1 },
      },
      {
        id: 'ate-o-fim',
        label: 'Fico até o último, mas aí vou dormir',
        icon: '🎶',
        weights: { energia: 1, afeto: 1 },
      },
      {
        id: 'um-canto',
        label: 'Fui, mas passei a noite num canto conversando com uma pessoa',
        icon: '🫂',
        weights: { afeto: 2, intelecto: 1 },
      },
    ],
  },
  {
    id: 'energia-fila',
    trait: 'energia',
    prompt: 'Meia hora de fila, sem nada pra fazer.',
    options: [
      {
        id: 'ando',
        label: 'Não paro quieto, ando de um lado pro outro',
        icon: '🚶',
        weights: { energia: 3 },
      },
      {
        id: 'nao-fazer-nada',
        label: 'Aproveito pra não fazer absolutamente nada',
        icon: '😌',
        weights: { energia: -3 },
      },
      {
        id: 'celular',
        label: 'Celular na mão, resolvo umas coisas',
        icon: '📲',
        weights: { energia: 1, intelecto: 1 },
      },
      {
        id: 'espero',
        label: 'Espero parado, tranquilo',
        icon: '🧘',
        weights: { energia: -1, disciplina: 1 },
      },
      {
        id: 'conversa',
        label: 'Puxo conversa com quem tá do lado',
        icon: '💬',
        weights: { afeto: 2, coragem: 1 },
      },
    ],
  },
  {
    id: 'energia-folga',
    trait: 'energia',
    prompt: 'Dois dias livres na frente. O plano é:',
    options: [
      {
        id: 'tres-por-dia',
        label: 'Três programas por dia, e ainda sobra vontade',
        icon: '🎢',
        weights: { energia: 3, curiosidade: 1 },
      },
      {
        id: 'um-no-total',
        label: 'Um programa no fim de semana todo',
        icon: '🛖',
        weights: { energia: -1 },
      },
      {
        id: 'nada',
        label: 'Nada. Nada mesmo',
        icon: '🕯️',
        weights: { energia: -3, curiosidade: -1 },
      },
      {
        id: 'um-por-dia',
        label: 'Um programa bom por dia',
        icon: '🍽️',
        weights: { energia: 1, afeto: 1 },
      },
      {
        id: 'casa-com-gente',
        label: 'Casa cheia: chamo gente pra cá e não saio',
        icon: '🏠',
        weights: { afeto: 2, curiosidade: -1 },
      },
    ],
  },
  {
    id: 'energia-fala',
    trait: 'energia',
    prompt: 'Como as pessoas descrevem o seu jeito de falar?',
    options: [
      {
        id: 'pausado',
        label: 'Pausado, escolhendo as palavras',
        icon: '🗿',
        weights: { energia: -1, intelecto: 1 },
      },
      {
        id: 'rapido',
        label: 'Rápido, às vezes atropelando',
        icon: '💨',
        weights: { energia: 3, intelecto: -1 },
      },
      {
        id: 'baixinho',
        label: 'Baixinho, e pouco',
        icon: '🤫',
        weights: { energia: -3, afeto: -1 },
      },
      {
        id: 'animado',
        label: 'Animado',
        icon: '😄',
        weights: { energia: 1, afeto: 1 },
      },
      {
        id: 'depende-de-quem',
        label: 'Depende de com quem eu tô falando — muda completamente',
        icon: '🎭',
        weights: { afeto: 1, intelecto: 2 },
      },
    ],
  },
]

// ------------------------------------------------------------- intelecto
// Instintivo ↔ Estrategista: o peso da análise antes de agir.

const INTELECTO: QuizQuestion[] = [
  {
    id: 'intelecto-compra',
    trait: 'intelecto',
    prompt: 'Você vai trocar de celular.',
    options: [
      {
        id: 'planilha',
        label: 'Planilha comparando modelo, preço e bateria',
        icon: '📊',
        weights: { intelecto: 3, disciplina: 1 },
      },
      {
        id: 'amigo',
        label: 'Pergunto pro amigo que entende',
        icon: '🗣️',
        weights: { intelecto: -1, afeto: 1 },
      },
      {
        id: 'analises',
        label: 'Leio umas análises e decido',
        icon: '🔍',
        weights: { intelecto: 1 },
      },
      {
        id: 'na-hora',
        label: 'Pego o que me agradou na hora',
        icon: '✨',
        weights: { intelecto: -3, curiosidade: 1 },
      },
      {
        id: 'igual-ao-antigo',
        label: 'Compro igual ao que eu tinha — o que funciona não se mexe',
        icon: '🧱',
        weights: { curiosidade: -2, disciplina: 1 },
      },
    ],
  },
  {
    id: 'intelecto-caminho',
    trait: 'intelecto',
    prompt: 'Endereço novo, do outro lado da cidade.',
    options: [
      {
        id: 'mapa-na-hora',
        label: 'Abro o mapa na hora de sair',
        icon: '📍',
        weights: { intelecto: 1 },
      },
      {
        id: 'estudo',
        label: 'Estudo o trajeto na noite anterior',
        icon: '🧭',
        weights: { intelecto: 3, disciplina: 1 },
      },
      {
        id: 'instinto',
        label: 'No instinto — e me perco um pouco',
        icon: '🌫️',
        weights: { intelecto: -3, curiosidade: 1 },
      },
      {
        id: 'pergunto',
        label: 'Vou indo e pergunto no caminho',
        icon: '🤷',
        weights: { intelecto: -1, afeto: 1 },
      },
      {
        id: 'me-levam',
        label: 'Vou com quem já conhece o caminho',
        icon: '🚕',
        weights: { afeto: 2, energia: -1 },
      },
    ],
  },
  {
    id: 'intelecto-decisao',
    trait: 'intelecto',
    prompt: 'Uma decisão grande: mudar de cidade, de trabalho, de vida.',
    options: [
      {
        id: 'sinto',
        label: 'Sinto qual é a certa',
        icon: '💫',
        weights: { intelecto: -1, curiosidade: 1 },
      },
      {
        id: 'papel',
        label: 'Prós e contras no papel, com peso pra cada um',
        icon: '✍️',
        weights: { intelecto: 3, disciplina: 1 },
      },
      {
        id: 'dez-segundos',
        label: 'Dez segundos e tá decidido',
        icon: '🎯',
        weights: { intelecto: -3, coragem: 1 },
      },
      {
        id: 'durmo',
        label: 'Durmo em cima por umas noites',
        icon: '🌙',
        weights: { intelecto: 1, disciplina: 1 },
      },
      {
        id: 'decido-junto',
        label: 'Converso com quem me conhece e decido junto',
        icon: '🗨️',
        weights: { afeto: 2, coragem: -1 },
      },
    ],
  },
  {
    id: 'intelecto-jogo',
    trait: 'intelecto',
    prompt: 'Um jogo novo na mão, que você nunca viu.',
    options: [
      {
        id: 'manual',
        label: 'Leio tudo antes de começar',
        icon: '📖',
        weights: { intelecto: 3, disciplina: 1 },
      },
      {
        id: 'apanhando',
        label: 'Pulo pra dentro e aprendo apanhando',
        icon: '⚔️',
        weights: { intelecto: -1, coragem: 1 },
      },
      {
        id: 'tutorial',
        label: 'Faço o tutorial direitinho',
        icon: '🎮',
        weights: { intelecto: 1 },
      },
      {
        id: 'botoes',
        label: 'Aperto todos os botões pra ver o que acontece',
        icon: '🕹️',
        weights: { intelecto: -3, curiosidade: 1 },
      },
      {
        id: 'nao-jogo',
        label: 'Jogo não é a minha praia',
        icon: '🚫',
        weights: { curiosidade: -2, energia: -1 },
      },
    ],
  },
  {
    id: 'intelecto-quebrou',
    trait: 'intelecto',
    prompt: 'Quebrou uma coisa que você usa todo dia.',
    options: [
      {
        id: 'video',
        label: 'Procuro um vídeo e sigo o passo a passo',
        icon: '📺',
        weights: { intelecto: 1, disciplina: 1 },
      },
      {
        id: 'entendo',
        label: 'Abro, entendo como funciona, aí conserto',
        icon: '🔬',
        weights: { intelecto: 3, curiosidade: 1 },
      },
      {
        id: 'chamo',
        label: 'Chamo alguém que saiba',
        icon: '☎️',
        weights: { intelecto: -3, afeto: 1 },
      },
      {
        id: 'vou-mexendo',
        label: 'Vou mexendo até voltar a funcionar',
        icon: '🔨',
        weights: { intelecto: -1, coragem: 1 },
      },
      {
        id: 'compro-outro',
        label: 'Compro outro — meu tempo vale mais que o conserto',
        icon: '💳',
        weights: { energia: 2, disciplina: -1 },
      },
    ],
  },
]

// ----------------------------------------------------------------- afeto
// Reservado ↔ Acolhedor: quanto a pessoa se abre e cuida de quem está perto.

const AFETO: QuizQuestion[] = [
  {
    id: 'afeto-ligacao',
    trait: 'afeto',
    prompt: 'Um amigo liga chorando às duas da manhã.',
    options: [
      {
        id: 'fico',
        label: 'Atendo e fico o tempo que precisar',
        icon: '🌙',
        weights: { afeto: 3, disciplina: 1 },
      },
      {
        id: 'de-manha',
        label: 'Mando mensagem e ligo de manhã, com calma',
        icon: '⏰',
        weights: { afeto: -1, disciplina: 1 },
      },
      {
        id: 'resolvo',
        label: 'Atendo e já começo a resolver o problema dele',
        icon: '🔧',
        weights: { afeto: 1, intelecto: 1 },
      },
      {
        id: 'mudo',
        label: 'Sendo honesto: meu celular tá no mudo',
        icon: '🔇',
        weights: { afeto: -3, energia: -1 },
      },
      {
        id: 'por-escrito',
        label: 'Respondo por escrito — falar na hora me trava',
        icon: '💬',
        weights: { coragem: -2, intelecto: 1 },
      },
    ],
  },
  {
    id: 'afeto-mudanca',
    trait: 'afeto',
    prompt: 'Sábado, oito da manhã: um amigo está se mudando de casa.',
    options: [
      {
        id: 'desculpa',
        label: 'Dou uma desculpa boa',
        icon: '😬',
        weights: { afeto: -1 },
      },
      {
        id: 'com-cafe',
        label: 'Chego cedo, com café pra todo mundo',
        icon: '📦',
        weights: { afeto: 3, energia: 1 },
      },
      {
        id: 'vi-depois',
        label: 'Vi a mensagem no domingo',
        icon: '📵',
        weights: { afeto: -3, disciplina: -1 },
      },
      {
        id: 'a-tarde',
        label: 'Apareço à tarde pra ajudar no que faltar',
        icon: '🚚',
        weights: { afeto: 1 },
      },
      {
        id: 'pago-o-almoco',
        label: 'Não vou carregar caixa, mas pago o almoço de todos',
        icon: '🍕',
        weights: { intelecto: 2, energia: -1 },
      },
    ],
  },
  {
    id: 'afeto-estranho',
    trait: 'afeto',
    prompt: 'Alguém que você não conhece começa a chorar do seu lado.',
    options: [
      {
        id: 'pergunto',
        label: 'Pergunto se posso ajudar',
        icon: '🤍',
        weights: { afeto: 3, coragem: 1 },
      },
      {
        id: 'finjo',
        label: 'Finjo não ver, por respeito',
        icon: '🙈',
        weights: { afeto: -1, intelecto: 1 },
      },
      {
        id: 'por-perto',
        label: 'Ofereço um lenço e fico por perto, quieto',
        icon: '💧',
        weights: { afeto: 1 },
      },
      {
        id: 'mudo-de-lugar',
        label: 'Mudo de lugar',
        icon: '🚶',
        weights: { afeto: -3, coragem: -1 },
      },
      {
        id: 'chamo-quem-pode',
        label: 'Procuro alguém dali que possa ajudar de verdade',
        icon: '🧑‍✈️',
        weights: { intelecto: 2, disciplina: 1 },
      },
    ],
  },
  {
    id: 'afeto-boa-noticia',
    trait: 'afeto',
    prompt: 'Aconteceu uma coisa boa com você hoje. A primeira coisa que você faz:',
    options: [
      {
        id: 'guardo',
        label: 'Guardo pra mim e curto sozinho',
        icon: '🪙',
        weights: { afeto: -1, intelecto: 1 },
      },
      {
        id: 'ligo',
        label: 'Ligo pra alguém antes de qualquer outra coisa',
        icon: '📞',
        weights: { afeto: 3, energia: 1 },
      },
      {
        id: 'ninguem-sabe',
        label: 'Ninguém precisa saber',
        icon: '🚪',
        weights: { afeto: -3, curiosidade: -1 },
      },
      {
        id: 'no-jantar',
        label: 'Conto no jantar, com calma',
        icon: '🍝',
        weights: { afeto: 1 },
      },
      {
        id: 'posto',
        label: 'Posto e vejo quem responde',
        icon: '📸',
        weights: { energia: 2, curiosidade: 1 },
      },
    ],
  },
  {
    id: 'afeto-peso',
    trait: 'afeto',
    prompt: 'Alguém te confia um problema pesado, sem solução rápida.',
    options: [
      {
        id: 'escuto',
        label: 'Escuto até o fim e digo o que penso',
        icon: '👂',
        weights: { afeto: 1, intelecto: 1 },
      },
      {
        id: 'carrego',
        label: 'Carrego junto — ligo depois pra saber como tá',
        icon: '🫂',
        weights: { afeto: 3, disciplina: 1 },
      },
      {
        id: 'distancia',
        label: 'Mantenho distância desse tipo de conversa',
        icon: '🧊',
        weights: { afeto: -3, coragem: -1 },
      },
      {
        id: 'sem-saber',
        label: 'Escuto, mas fico sem saber o que fazer',
        icon: '😶',
        weights: { afeto: -1 },
      },
      {
        id: 'no-pratico',
        label: 'Ajudo no prático: comida, carona, papelada',
        icon: '🧰',
        weights: { disciplina: 2, intelecto: 1 },
      },
    ],
  },
]

// ----------------------------------------------------------- curiosidade
// Raiz firme ↔ Explorador: a atração que o desconhecido exerce.

const CURIOSIDADE: QuizQuestion[] = [
  {
    id: 'curiosidade-cardapio',
    trait: 'curiosidade',
    prompt: 'Restaurante que você já conhece, cardápio na mão.',
    options: [
      {
        id: 'nunca-pedi',
        label: 'Sempre um prato que eu nunca pedi',
        icon: '🍜',
        weights: { curiosidade: 3 },
      },
      {
        id: 'quase-sempre-o-mesmo',
        label: 'Quase sempre o mesmo',
        icon: '🍕',
        weights: { curiosidade: -1, disciplina: 1 },
      },
      {
        id: 'varia',
        label: 'Varia de vez em quando',
        icon: '🥗',
        weights: { curiosidade: 1 },
      },
      {
        id: 'o-de-sempre',
        label: 'O de sempre. Sempre',
        icon: '🧾',
        weights: { curiosidade: -3, disciplina: 1 },
      },
      {
        id: 'recomendacao',
        label: 'Pergunto o que a casa recomenda e vou nisso',
        icon: '👨‍🍳',
        weights: { afeto: 2, intelecto: 1 },
      },
    ],
  },
  {
    id: 'curiosidade-caminho',
    trait: 'curiosidade',
    prompt: 'O caminho de volta pra casa.',
    options: [
      {
        id: 'mesmo-ha-anos',
        label: 'O mesmo há anos, no automático',
        icon: '⛓️',
        weights: { curiosidade: -3, disciplina: 1 },
      },
      {
        id: 'rua-diferente',
        label: 'Rua diferente sempre que dá',
        icon: '🛤️',
        weights: { curiosidade: 3, energia: 1 },
      },
      {
        id: 'mais-pratico',
        label: 'O mesmo — é mais prático',
        icon: '🚏',
        weights: { curiosidade: -1, intelecto: 1 },
      },
      {
        id: 'as-vezes-mudo',
        label: 'Às vezes eu mudo, só por variar',
        icon: '🚲',
        weights: { curiosidade: 1 },
      },
      {
        id: 'o-que-o-app-mandar',
        label: 'O que o aplicativo mandar, eu obedeço',
        icon: '📱',
        weights: { intelecto: 2, disciplina: 1 },
      },
    ],
  },
  {
    id: 'curiosidade-ferias',
    trait: 'curiosidade',
    prompt: 'Uma semana de folga e dinheiro pra viajar.',
    options: [
      {
        id: 'organizado',
        label: 'Um lugar novo, mas com tudo organizado antes',
        icon: '✈️',
        weights: { curiosidade: 1, disciplina: 1 },
      },
      {
        id: 'nome-impronunciavel',
        label: 'Um lugar cujo nome eu nem sei pronunciar',
        icon: '🌍',
        weights: { curiosidade: 3, coragem: 1 },
      },
      {
        id: 'ja-conheco',
        label: 'Um lugar que eu já conheço e gosto',
        icon: '🏨',
        weights: { curiosidade: -1, afeto: 1 },
      },
      {
        id: 'mesma-praia',
        label: 'A mesma praia de todo ano',
        icon: '🏖️',
        weights: { curiosidade: -3, afeto: 1 },
      },
      {
        id: 'fico-em-casa',
        label: 'Não viajo: uso a folga pra ficar em casa',
        icon: '🏡',
        weights: { energia: -2, afeto: -1 },
      },
    ],
  },
  {
    id: 'curiosidade-porta',
    trait: 'curiosidade',
    prompt:
      'Uma porta sem placa, entreaberta, num corredor por onde você passa todo dia.',
    options: [
      {
        id: 'espio',
        label: 'Espio de longe, sem entrar',
        icon: '👀',
        weights: { curiosidade: 1 },
      },
      {
        id: 'sigo',
        label: 'Sigo o meu caminho',
        icon: '🚶‍♂️',
        weights: { curiosidade: -1, disciplina: 1 },
      },
      {
        id: 'abro',
        label: 'Abro',
        icon: '🚪',
        weights: { curiosidade: 3, coragem: 1 },
      },
      {
        id: 'nunca-notei',
        label: 'Nunca nem tinha notado essa porta',
        icon: '😐',
        weights: { curiosidade: -3, intelecto: -1 },
      },
      {
        id: 'pergunto-o-que-e',
        label: 'Pergunto pra alguém o que tem ali dentro',
        icon: '🗣️',
        weights: { afeto: 2, intelecto: 1 },
      },
    ],
  },
  {
    id: 'curiosidade-assunto',
    trait: 'curiosidade',
    prompt: 'Alguém puxa um assunto que você não entende.',
    options: [
      {
        id: 'nao-interessa',
        label: 'Não me interessa',
        icon: '🥱',
        weights: { curiosidade: -3, afeto: -1 },
      },
      {
        id: 'tres-da-manha',
        label: 'Vou dormir às três da manhã lendo sobre isso',
        icon: '🕳️',
        weights: { curiosidade: 3, intelecto: 1 },
      },
      {
        id: 'resumo',
        label: 'Leio um resumo depois',
        icon: '📄',
        weights: { curiosidade: 1, intelecto: 1 },
      },
      {
        id: 'quem-entende',
        label: 'Fica pra quem entende',
        icon: '🤏',
        weights: { curiosidade: -1 },
      },
      {
        id: 'me-explica',
        label: 'Peço pra pessoa me explicar ali mesmo',
        icon: '🙋',
        weights: { afeto: 1, coragem: 2 },
      },
    ],
  },
]

/** Os seis blocos, indexados pelo eixo que medem. */
export const QUIZ_BY_TRAIT: Record<TraitId, QuizQuestion[]> = {
  coragem: CORAGEM,
  disciplina: DISCIPLINA,
  energia: ENERGIA,
  intelecto: INTELECTO,
  afeto: AFETO,
  curiosidade: CURIOSIDADE,
}

/**
 * A ordem de apresentação intercala os eixos: a pergunta 1 de cada eixo, depois
 * a 2 de cada, e assim por diante. Cinco perguntas seguidas sobre rotina cansam
 * e entregam o que a pergunta mede — assim o assunto muda a cada tela.
 */
export const QUIZ: QuizQuestion[] = Array.from(
  { length: QUESTIONS_PER_TRAIT },
  (_, round) => TRAIT_IDS.map((trait) => QUIZ_BY_TRAIT[trait][round]),
).flat()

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
