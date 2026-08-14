'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useSyncExternalStore } from 'react'

import background from '../../public/background.png'
import { Pokeball } from '@/components/Pokeball'
import { RarityBadge, TypeBadge } from '@/components/PokemonCard'
import { TrainerAvatar } from '@/components/TrainerAvatar'
import { TypeIcon } from '@/components/TypeIcon'
import { archetypeOf, displayName } from '@/lib/match/narrative'
import { typeGradient } from '@/lib/pokemon-ui'
import { usePartner, type SavedPartner } from '@/lib/storage'

/** Quantas espécies o dataset cobre — a Pokédex nacional inteira, sem lacunas. */
const DEX_SIZE = 1025

/**
 * A arte oficial de um número da Pokédex.
 *
 * A URL é previsível pelo id e as 1.025 espécies do dataset têm arte oficial, o
 * que deixa a capa sortear sem receber o dataset (~700 KB) no browser.
 */
function coverArt(id: number) {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`
}

// O sorteio acontece uma vez por carregamento da página e fica em cache: o
// getSnapshot de useSyncExternalStore precisa devolver o MESMO valor enquanto
// nada muda, senão o React entra em loop de render.
let coverId: number | null = null

function readCover() {
  if (coverId === null) coverId = 1 + Math.floor(Math.random() * DEX_SIZE)
  return coverId
}

/** Nada externo muda, então não há a que se inscrever. */
const noSubscribe = () => () => {}

/** No servidor não há sorteio — o HTML estático é o mesmo para todo mundo. */
const noCover = () => null

/**
 * Sorteia o Pokémon da capa a cada visita.
 *
 * O sorteio é no cliente porque esta página é estática: feito no servidor sairia
 * um número congelado no build, igual para todos até o próximo deploy. Com
 * useSyncExternalStore o servidor renderiza sem capa e o número entra na
 * hidratação, sem o setState-dentro-de-efeito que a lint (com razão) barra.
 */
function useRandomCover() {
  return useSyncExternalStore(noSubscribe, readCover, noCover)
}

export default function HomePage() {
  // No servidor o snapshot é `null`, então a boas-vindas é o que sai no HTML —
  // segurar a tela em branco até hidratar deixaria todo primeiro acesso
  // olhando para o nada. Quem já tem parceiro troca de tela na hidratação.
  const partner = usePartner()

  return partner ? <PartnerHome partner={partner} /> : <Welcome />
}

/**
 * O vale, cobrindo a viewport inteira — inclusive fora da coluna de 30rem em
 * que o app vive, senão a paisagem viraria uma tira no meio da tela grande.
 *
 * `fixed` em vez de `absolute` para a foto não rolar com o conteúdo, e `sizes`
 * declarado porque com `fill` o browser precisa saber a largura de exibição
 * para escolher no srcset — sem isso baixa o arquivo maior em qualquer tela.
 *
 * Precisa ficar dentro de um ancestral com `isolate`: o fundo opaco do `body`
 * é pintado depois dos z-index negativos do contexto raiz, e cobriria a foto.
 */
function Backdrop() {
  return (
    <>
      <div className="fixed inset-0 -z-10">
        <Image
          src={background}
          alt=""
          fill
          priority
          quality={90}
          placeholder="blur"
          sizes="100vw"
          className="object-cover object-[50%_58%]"
        />
      </div>
      <div className="hero-veil fixed inset-0 -z-10" aria-hidden />
    </>
  )
}

/** Marca e atalho para o perfil, sobre o céu. */
function HomeBar() {
  return (
    <header className="relative flex items-center justify-between px-5 pt-5 sm:px-8 sm:pt-7">
      <Link href="/pokedex" className="flex items-center gap-2">
        <Pokeball className="size-7 drop-shadow-md" />
        <span className="hero-copy text-lg font-extrabold tracking-tight">
          Pokématch
        </span>
      </Link>

      <Link
        href="/perfil"
        aria-label="Seu perfil"
        className="rounded-full ring-2 ring-white/70 transition active:scale-95"
      >
        <TrainerAvatar className="size-11 rounded-full drop-shadow-lg" />
      </Link>
    </header>
  )
}

/** Folhas levadas pelo vento — o único movimento contínuo da abertura. */
function Leaves() {
  const leaves = [
    { left: '58%', top: '6%', delay: '0s', size: 'size-4' },
    { left: '74%', top: '16%', delay: '5s', size: 'size-3' },
    { left: '88%', top: '30%', delay: '9s', size: 'size-5' },
  ]

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {leaves.map((leaf) => (
        <TypeIcon
          key={leaf.left}
          type="grass"
          className={`absolute animate-drift text-lime-200/90 drop-shadow ${leaf.size}`}
          style={{ left: leaf.left, top: leaf.top, animationDelay: leaf.delay }}
        />
      ))}
    </div>
  )
}

function Welcome() {
  const cover = useRandomCover()

  return (
    /* `h-dvh` + `overflow-hidden`: a abertura é exatamente uma tela, sem rolagem.
       Como nada rola, os tamanhos que empilham na vertical (bola, respiros, capa)
       escalam por `vh` — em tela baixa tudo encolhe junto em vez de vazar. */
    <main className="relative isolate flex h-dvh flex-col overflow-hidden">
      <Backdrop />
      <Leaves />

      <HomeBar />

      {/* a capa fica embaixo, na grama, então a coluna de texto reserva o espaço
          dela em vez de centralizar na tela inteira */}
      <div className="relative mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-6 pb-[clamp(6rem,24vh,13rem)] text-center">
        <div className="relative animate-rise">
          <div className="absolute -inset-8 rounded-full bg-white/25 blur-2xl" />
          <Pokeball className="relative size-[clamp(3rem,8vh,5rem)] animate-float drop-shadow-2xl" />
        </div>

        {/* 2rem é o maior corpo em que "Todo treinador começa" ainda cabe em uma
            linha na tela de 390px — acima disso a chamada quebra em três */}
        <h1 className="hero-copy mt-[clamp(1rem,3vh,2rem)] animate-rise text-[clamp(1.5rem,4vh,2rem)] font-bold leading-[1.15] [animation-delay:80ms]">
          Todo treinador começa
          <br />
          com um parceiro.
        </h1>

        <p className="hero-copy mt-4 max-w-sm animate-rise text-[15px] leading-relaxed text-white/90 [animation-delay:160ms]">
          Doze perguntas sobre o seu jeito de ser. No fim, o Pokémon entre os{' '}
          <strong className="font-semibold text-white">1.025</strong> da Pokédex que
          mais combina com você — e o porquê, eixo por eixo.
        </p>

        <Link
          href="/quiz"
          className="mt-[clamp(1.25rem,4vh,2.25rem)] inline-flex w-full max-w-xs animate-rise items-center justify-center gap-2.5 rounded-2xl bg-accent px-8 py-4 text-base font-bold text-accent-ink shadow-xl shadow-ink/30 transition active:scale-95 [animation-delay:240ms]"
        >
          <Pokeball className="size-5" />
          Descobrir meu parceiro
        </Link>

        <Link
          href="/pokedex"
          className="hero-copy mt-4 animate-rise text-sm font-semibold text-white/85 transition hover:text-white [animation-delay:300ms]"
        >
          Só quero olhar a Pokédex →
        </Link>
      </div>

      {/* altura fixa com object-contain: as artes têm proporções diferentes, e sem
          isso um Onix deitado ocuparia o dobro da largura de um Pichu e sairia da
          grama. Ancorada na base da tela, acima da tab bar. */}
      {cover !== null && (
        <img
          key={cover}
          src={coverArt(cover)}
          alt=""
          draggable={false}
          className="pointer-events-none absolute bottom-[max(5.5rem,env(safe-area-inset-bottom))] left-[max(0.5rem,3vw)] h-[clamp(7rem,22vh,14rem)] w-auto animate-rise object-contain object-bottom drop-shadow-2xl"
        />
      )}
    </main>
  )
}

function PartnerHome({ partner }: { partner: SavedPartner }) {
  const { result } = partner
  const pokemon = result.pokemon
  const archetype = archetypeOf(result.userTraits)

  return (
    /* esta é a tela que rola (cartão, atalhos), então volta a ser coluna de
       celular e reserva o respiro da tab bar */
    <main className="app-shell relative isolate min-h-dvh pb-28">
      {/* a mesma foto da abertura, cortada na faixa de céu e apagada até o fundo
          do app — as duas telas de início são a mesma tela */}
      <div className="absolute inset-x-0 top-0 -z-10 h-64" aria-hidden>
        <Image
          src={background}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-top"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/30 via-ink/70 to-ink" />
      </div>

      <HomeBar />

      <header className="relative mt-6 animate-rise px-5">
        <p className="text-sm text-text-2">
          {partner.name ? `Olá, ${partner.name}` : 'Olá, treinador'}
        </p>
        <h1 className="mt-1 text-2xl font-bold">Seu parceiro inicial</h1>
      </header>

      <div className="px-5">
        <Link
          href="/resultado"
          className="relative mt-5 block animate-rise overflow-hidden rounded-[2rem] border border-line bg-surface p-6 shadow-xl shadow-ink/40 [animation-delay:80ms]"
        >
          <div
            className="pointer-events-none absolute inset-0"
            style={{ background: typeGradient(pokemon.types) }}
          />

          <div className="relative flex items-center gap-4">
            <img
              src={pokemon.sprite}
              alt={displayName(pokemon.name)}
              className="size-32 shrink-0 object-contain drop-shadow-2xl"
            />

            <div className="min-w-0">
              <p className="text-xs font-semibold tabular-nums text-text-3">
                Nº {String(pokemon.id).padStart(4, '0')}
              </p>
              <h2 className="truncate text-2xl font-bold">
                {displayName(pokemon.name)}
              </h2>

              <div className="mt-2 flex flex-wrap gap-1.5">
                {pokemon.types.map((type) => (
                  <TypeBadge key={type} type={type} size="sm" />
                ))}
              </div>

              <p className="mt-3 text-sm text-text-2">
                <strong className="text-accent">{result.affinity}%</strong> de afinidade
              </p>
            </div>
          </div>

          <div className="relative mt-5 flex items-center justify-between border-t border-line/70 pt-4">
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-wide text-text-3">
                Seu perfil
              </p>
              <p className="truncate text-sm font-semibold">{archetype.title}</p>
            </div>
            <RarityBadge rarity={pokemon.rarity} />
          </div>
        </Link>

        <div className="mt-4 grid animate-rise grid-cols-2 gap-3 [animation-delay:160ms]">
          <Link
            href="/pokedex"
            className="rounded-2xl border border-line bg-surface px-4 py-5 transition active:scale-95"
          >
            <p className="text-sm font-semibold">Pokédex</p>
            <p className="mt-0.5 text-xs text-text-3">Explorar as 1.025 espécies</p>
          </Link>
          <Link
            href="/perfil"
            className="rounded-2xl border border-line bg-surface px-4 py-5 transition active:scale-95"
          >
            <p className="text-sm font-semibold">Seu perfil</p>
            <p className="mt-0.5 text-xs text-text-3">Os seis eixos e o cálculo</p>
          </Link>
        </div>
      </div>
    </main>
  )
}
