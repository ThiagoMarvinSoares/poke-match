/** Constantes de apresentação: cores e nomes de tipo, rótulos de raridade. */
import type { RarityTier } from './match/types'

export const TYPE_COLOR: Record<string, string> = {
  normal: '#9a9a78',
  fire: '#ee8130',
  water: '#6390f0',
  electric: '#e8c022',
  grass: '#7ac74c',
  ice: '#79c9c6',
  fighting: '#d64a42',
  poison: '#b354b0',
  ground: '#dbb45c',
  flying: '#a98ff3',
  psychic: '#f95587',
  bug: '#a6b91a',
  rock: '#b6a136',
  ghost: '#8267ab',
  dragon: '#7b4bfc',
  dark: '#8a6d57',
  steel: '#b7b7ce',
  fairy: '#d685ad',
}

export const TYPE_LABEL: Record<string, string> = {
  normal: 'Normal',
  fire: 'Fogo',
  water: 'Água',
  electric: 'Elétrico',
  grass: 'Planta',
  ice: 'Gelo',
  fighting: 'Lutador',
  poison: 'Venenoso',
  ground: 'Terrestre',
  flying: 'Voador',
  psychic: 'Psíquico',
  bug: 'Inseto',
  rock: 'Pedra',
  ghost: 'Fantasma',
  dragon: 'Dragão',
  dark: 'Sombrio',
  steel: 'Aço',
  fairy: 'Fada',
}

export const RARITY_STYLE: Record<RarityTier, { label: string; color: string }> = {
  comum: { label: 'Comum', color: '#9a9aae' },
  incomum: { label: 'Incomum', color: '#4ec9a0' },
  raro: { label: 'Raro', color: '#4a9eff' },
  'ultra-raro': { label: 'Ultra-raro', color: '#b47bff' },
  lendario: { label: 'Lendário', color: '#ffb020' },
  mitico: { label: 'Mítico', color: '#ff5fa2' },
}

export const STAT_LABEL: Record<string, string> = {
  hp: 'HP',
  atk: 'Ataque',
  def: 'Defesa',
  spa: 'Atq. Esp.',
  spd: 'Def. Esp.',
  spe: 'Velocidade',
}

export function typeColor(type: string): string {
  return TYPE_COLOR[type] ?? '#7f7f95'
}

/** Gradiente de fundo derivado dos tipos do Pokémon. */
export function typeGradient(types: string[]): string {
  const first = typeColor(types[0])
  const second = typeColor(types[1] ?? types[0])
  return `linear-gradient(140deg, ${first}55 0%, ${second}22 55%, transparent 100%)`
}

/**
 * Puxa uma cor da paleta para a tinta escura, para uso sobre superfície clara.
 *
 * As cores de tipo e raridade foram escolhidas para fundo escuro: amarelo
 * elétrico ou o cinza do tipo Aço somem no papel do visor. A mistura mantém a
 * cor reconhecível e o contraste acima de 4.5:1 nos dezoito tipos.
 */
export function inkOnLight(color: string, percent = 62): string {
  return `color-mix(in oklab, ${color} ${percent}%, #101423)`
}

/** Fundo, borda e tinta de um chip de tipo sobre superfície clara. */
export function typeChipStyle(type: string) {
  const color = typeColor(type)

  return {
    background: `color-mix(in oklab, ${color} 15%, white)`,
    borderColor: `color-mix(in oklab, ${color} 34%, white)`,
    color: inkOnLight(color),
  }
}
