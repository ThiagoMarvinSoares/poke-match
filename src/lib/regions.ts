/** As regiões, na ordem das gerações. O `gen` casa com PokemonRecord.generation. */
export const REGIONS = [
  { gen: 1, name: 'Kanto' },
  { gen: 2, name: 'Johto' },
  { gen: 3, name: 'Hoenn' },
  { gen: 4, name: 'Sinnoh' },
  { gen: 5, name: 'Unova' },
  { gen: 6, name: 'Kalos' },
  { gen: 7, name: 'Alola' },
  { gen: 8, name: 'Galar' },
  { gen: 9, name: 'Paldea' },
] as const

/** Kanto é o padrão: é o Pokédex que este aparelho imita. */
export const DEFAULT_REGION = 1

export function regionName(gen: number): string {
  return REGIONS.find((r) => r.gen === gen)?.name ?? 'Desconhecida'
}
