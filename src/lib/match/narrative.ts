/**
 * Traduz números em texto: arquétipo do usuário e o "por que este Pokémon".
 *
 * Mantido separado do engine para que o motor continue sendo só matemática e
 * a suíte de validação não precise passar por cima de nenhuma frase.
 */
import { TRAIT_BY_ID, TRAIT_IDS, type TraitId, type TraitVector } from './types'
import type { MatchResult, TraitBreakdown } from './engine'

const ARCHETYPE_NOUN: Record<TraitId, string> = {
  coragem: 'Destemido',
  disciplina: 'Guardião',
  energia: 'Fagulha',
  intelecto: 'Estrategista',
  afeto: 'Acolhedor',
  curiosidade: 'Explorador',
}

/** Fragmento que abre a frase — sempre termina em vírgula. */
const OPENING: Record<TraitId, string> = {
  coragem: 'Você vai de frente,',
  disciplina: 'Você constrói tijolo por tijolo,',
  energia: 'Você vive em movimento,',
  intelecto: 'Você lê o tabuleiro antes de mover a peça,',
  afeto: 'Você cuida antes mesmo de pedirem,',
  curiosidade: 'Você segue o que ainda não conhece,',
}

/** Fragmento que fecha a frase — sempre começa com "e". */
const CLOSING: Record<TraitId, string> = {
  coragem: 'e não recua quando aperta.',
  disciplina: 'e não larga o que começou.',
  energia: 'e num ritmo que pouca gente acompanha.',
  intelecto: 'e sempre um passo à frente na cabeça.',
  afeto: 'e nunca sozinho.',
  curiosidade: 'e sempre de olho no próximo horizonte.',
}

/** Eixos ordenados pelo quanto se afastam do meio — os que definem a pessoa. */
export function dominantTraits(vector: TraitVector, count = 2): TraitId[] {
  return [...TRAIT_IDS]
    .sort((a, b) => Math.abs(vector[b] - 50) - Math.abs(vector[a] - 50))
    .slice(0, count)
}

export function archetypeOf(vector: TraitVector): { title: string; tagline: string } {
  const [first, second] = dominantTraits(vector, 2)

  // um eixo baixo define tanto quanto um alto, mas o nome muda de lado
  const noun =
    vector[first] >= 50
      ? ARCHETYPE_NOUN[first]
      : ARCHETYPE_NOUN[
          [...TRAIT_IDS].sort((a, b) => vector[b] - vector[a])[0]
        ]

  const opening = vector[first] >= 50 ? OPENING[first] : OPENING[second]
  const closing = vector[second] >= 50 ? CLOSING[second] : CLOSING[first]

  return {
    title: noun,
    tagline: `${opening} ${closing}`,
  }
}

/** Rótulo curto para um valor de eixo. */
export function levelLabel(value: number): string {
  if (value >= 80) return 'muito alto'
  if (value >= 62) return 'alto'
  if (value >= 38) return 'equilibrado'
  if (value >= 20) return 'baixo'
  return 'muito baixo'
}

/**
 * Os eixos que mais justificam o match: alinhamento alto onde o usuário é
 * marcante. Um eixo em que ambos são medianos não explica nada.
 */
export function topAlignments(result: MatchResult, count = 3): TraitBreakdown[] {
  return [...result.breakdown]
    .map((entry) => ({
      entry,
      salience: Math.abs(entry.user - 50),
    }))
    .sort(
      (a, b) =>
        b.entry.alignment + b.salience * 0.8 - (a.entry.alignment + a.salience * 0.8),
    )
    .slice(0, count)
    .map((x) => x.entry)
}

/** Frase de uma linha explicando um eixo do match. */
export function reasonFor(entry: TraitBreakdown, pokemonName: string): string {
  const label = TRAIT_BY_ID[entry.trait].label.toLowerCase()
  const side = entry.user >= 50 ? TRAIT_BY_ID[entry.trait].high : TRAIT_BY_ID[entry.trait].low

  return `${label} ${levelLabel(entry.user)} — ${side.toLowerCase()}, igual a ${pokemonName}.`
}

export function displayName(name: string): string {
  return name
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}
