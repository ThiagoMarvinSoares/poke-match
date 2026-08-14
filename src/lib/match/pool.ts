import dataset from '@/data/pokemon-dataset.json'
import { buildScoredPool } from './traits'
import type { PokemonRecord, ScoredPokemon } from './types'

let cached: ScoredPokemon[] | null = null

/**
 * O pool inteiro já projetado no espaço de traços.
 *
 * A projeção é relativa ao conjunto (percentis), então roda uma vez só e fica
 * em memória. Como o dataset tem ~700 KB, mantenha as chamadas no servidor —
 * a UI recebe só o Pokémon resultante.
 */
export function getPool(): ScoredPokemon[] {
  if (!cached) cached = buildScoredPool(dataset as PokemonRecord[])
  return cached
}

export function findByName(name: string): ScoredPokemon | undefined {
  return getPool().find((p) => p.name === name)
}

export function findById(id: number): ScoredPokemon | undefined {
  return getPool().find((p) => p.id === id)
}
