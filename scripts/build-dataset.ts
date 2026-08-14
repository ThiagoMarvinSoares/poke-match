/**
 * Constrói o dataset local a partir da PokéAPI.
 *
 * Baixa todas as espécies + sua variedade padrão, extrai só os campos que o
 * motor de afinidade usa e grava em src/data/pokemon-dataset.json.
 *
 * Rodar: pnpm dataset
 *
 * As respostas cruas ficam em .cache/pokeapi/ para que re-execuções sejam
 * instantâneas e a PokéAPI não seja martelada a cada ajuste no formato.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const CACHE_DIR = join(ROOT, '.cache/pokeapi')
const OUT_FILE = join(ROOT, 'src/data/pokemon-dataset.json')

const API = 'https://pokeapi.co/api/v2'
const CONCURRENCY = 12

// ---------------------------------------------------------------- fetch utils

/** Busca uma URL da PokéAPI, servindo do cache em disco quando disponível. */
async function getJSON<T>(url: string): Promise<T> {
  const key = url.replace(`${API}/`, '').replace(/[/?=&]/g, '_') + '.json'
  const cached = join(CACHE_DIR, key)

  if (existsSync(cached)) {
    return JSON.parse(await readFile(cached, 'utf8')) as T
  }

  let lastErr: unknown
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(url)
      if (!res.ok) throw new Error(`HTTP ${res.status} em ${url}`)
      const body = await res.text()
      await writeFile(cached, body)
      return JSON.parse(body) as T
    } catch (err) {
      lastErr = err
      // backoff exponencial: 300ms, 900ms, 2.7s
      await new Promise((r) => setTimeout(r, 300 * 3 ** attempt))
    }
  }
  throw lastErr
}

/** Executa `worker` sobre `items` com no máximo `limit` chamadas simultâneas. */
async function pool<T, R>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length)
  let cursor = 0

  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (cursor < items.length) {
        const index = cursor++
        results[index] = await worker(items[index], index)
      }
    }),
  )

  return results
}

// ------------------------------------------------------------- tipos da API

type NamedRef = { name: string; url: string }

type SpeciesResponse = {
  id: number
  name: string
  base_happiness: number | null
  capture_rate: number
  hatch_counter: number | null
  growth_rate: NamedRef | null
  habitat: NamedRef | null
  color: NamedRef | null
  shape: NamedRef | null
  is_legendary: boolean
  is_mythical: boolean
  is_baby: boolean
  generation: NamedRef
  evolves_from_species: NamedRef | null
  egg_groups: NamedRef[]
  varieties: { is_default: boolean; pokemon: NamedRef }[]
  genera: { genus: string; language: NamedRef }[]
  flavor_text_entries: { flavor_text: string; language: NamedRef }[]
}

type PokemonResponse = {
  id: number
  name: string
  height: number
  weight: number
  base_experience: number | null
  types: { slot: number; type: NamedRef }[]
  stats: { base_stat: number; stat: NamedRef }[]
  abilities: { is_hidden: boolean; ability: NamedRef }[]
  sprites: {
    front_default: string | null
    other: {
      'official-artwork': { front_default: string | null }
      home?: { front_default: string | null }
    }
  }
}

// --------------------------------------------------------------------- build

/** Remove as quebras de linha de largura fixa que a PokéAPI herda dos jogos. */
function cleanFlavor(text: string): string {
  return text.replace(/[\n\f\r­]/g, ' ').replace(/\s+/g, ' ').trim()
}

const GENERATION_NUMBER: Record<string, number> = {
  'generation-i': 1,
  'generation-ii': 2,
  'generation-iii': 3,
  'generation-iv': 4,
  'generation-v': 5,
  'generation-vi': 6,
  'generation-vii': 7,
  'generation-viii': 8,
  'generation-ix': 9,
}

async function main() {
  await mkdir(CACHE_DIR, { recursive: true })
  await mkdir(dirname(OUT_FILE), { recursive: true })

  console.log('→ listando espécies...')
  const index = await getJSON<{ results: NamedRef[] }>(
    `${API}/pokemon-species?limit=20000`,
  )
  console.log(`  ${index.results.length} espécies`)

  console.log('→ baixando espécies...')
  let done = 0
  const species = await pool(index.results, CONCURRENCY, async (ref) => {
    const data = await getJSON<SpeciesResponse>(ref.url)
    if (++done % 100 === 0) console.log(`  espécies ${done}/${index.results.length}`)
    return data
  })

  console.log('→ baixando variedades padrão...')
  done = 0
  const forms = await pool(species, CONCURRENCY, async (sp) => {
    const variety = sp.varieties.find((v) => v.is_default) ?? sp.varieties[0]
    const data = await getJSON<PokemonResponse>(variety.pokemon.url)
    if (++done % 100 === 0) console.log(`  formas ${done}/${species.length}`)
    return data
  })

  // O estágio evolutivo sai do grafo `evolves_from_species` sem precisar bater
  // nos ~550 endpoints de evolution-chain: cada espécie já aponta para a anterior.
  const parentOf = new Map<string, string | null>()
  for (const sp of species) {
    parentOf.set(sp.name, sp.evolves_from_species?.name ?? null)
  }
  const hasChild = new Set<string>()
  for (const parent of parentOf.values()) {
    if (parent) hasChild.add(parent)
  }

  /** Quantos estágios evolutivos existem antes desta espécie (0 = forma base). */
  function stageOf(name: string): number {
    let stage = 0
    let cursor = parentOf.get(name) ?? null
    // o guard de 5 evita loop infinito caso a API traga um ciclo
    while (cursor && stage < 5) {
      stage++
      cursor = parentOf.get(cursor) ?? null
    }
    return stage
  }

  const dataset = species.map((sp, i) => {
    const form = forms[i]
    const stat = (key: string) =>
      form.stats.find((s) => s.stat.name === key)?.base_stat ?? 0

    const stats = {
      hp: stat('hp'),
      atk: stat('attack'),
      def: stat('defense'),
      spa: stat('special-attack'),
      spd: stat('special-defense'),
      spe: stat('speed'),
    }

    const flavor = sp.flavor_text_entries.find((e) => e.language.name === 'en')
    const genus = sp.genera.find((g) => g.language.name === 'en')

    return {
      id: sp.id,
      name: sp.name,
      types: form.types.sort((a, b) => a.slot - b.slot).map((t) => t.type.name),
      stats,
      bst: Object.values(stats).reduce((a, b) => a + b, 0),
      height: form.height,
      weight: form.weight,
      baseExp: form.base_experience ?? 0,
      happiness: sp.base_happiness ?? 50,
      captureRate: sp.capture_rate,
      hatchCounter: sp.hatch_counter ?? 20,
      growthRate: sp.growth_rate?.name ?? 'medium',
      habitat: sp.habitat?.name ?? null,
      color: sp.color?.name ?? 'gray',
      shape: sp.shape?.name ?? null,
      isLegendary: sp.is_legendary,
      isMythical: sp.is_mythical,
      isBaby: sp.is_baby,
      generation: GENERATION_NUMBER[sp.generation.name] ?? 0,
      stage: stageOf(sp.name),
      evolves: hasChild.has(sp.name),
      eggGroups: sp.egg_groups.map((g) => g.name),
      abilities: form.abilities.map((a) => a.ability.name),
      genus: genus?.genus ?? '',
      flavor: flavor ? cleanFlavor(flavor.flavor_text) : '',
      sprite:
        form.sprites.other['official-artwork'].front_default ??
        form.sprites.other.home?.front_default ??
        form.sprites.front_default ??
        '',
    }
  })

  dataset.sort((a, b) => a.id - b.id)

  await writeFile(OUT_FILE, JSON.stringify(dataset))

  const bytes = Buffer.byteLength(JSON.stringify(dataset))
  console.log(`\n✓ ${dataset.length} Pokémon → ${OUT_FILE}`)
  console.log(`  ${(bytes / 1024).toFixed(0)} KB`)
  console.log(`  lendários: ${dataset.filter((p) => p.isLegendary).length}`)
  console.log(`  míticos:   ${dataset.filter((p) => p.isMythical).length}`)
  console.log(`  sem sprite: ${dataset.filter((p) => !p.sprite).length}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
