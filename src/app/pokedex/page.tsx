import Link from 'next/link'
import { Suspense } from 'react'

import { DexBackdrop } from '@/components/DexBackdrop'
import { DexRow } from '@/components/DexRow'
import { PokedexSearch } from '@/components/PokedexSearch'
import { PokedexShell } from '@/components/PokedexShell'
import { getPool } from '@/lib/match/pool'
import { TYPE_LABEL } from '@/lib/pokemon-ui'
import { DEFAULT_REGION, regionName } from '@/lib/regions'

const PAGE_SIZE = 40

export const metadata = {
  title: 'Pokédex — Pokématch',
}

export default async function PokedexPage({ searchParams }: PageProps<'/pokedex'>) {
  const params = await searchParams
  const query = typeof params.q === 'string' ? params.q.trim().toLowerCase() : ''
  const type = typeof params.tipo === 'string' ? params.tipo : ''
  const region = typeof params.regiao === 'string' ? params.regiao : String(DEFAULT_REGION)
  const limit = Number(params.n) || PAGE_SIZE

  const pool = getPool()
  const filtered = pool.filter((pokemon) => {
    if (region !== 'all' && pokemon.generation !== Number(region)) return false
    if (type && !pokemon.types.includes(type)) return false
    if (!query) return true
    return pokemon.name.includes(query) || String(pokemon.id) === query
  })

  const visible = filtered.slice(0, limit)
  const remaining = filtered.length - visible.length

  const nextParams = new URLSearchParams()
  if (query) nextParams.set('q', query)
  if (type) nextParams.set('tipo', type)
  nextParams.set('regiao', region)
  nextParams.set('n', String(limit + PAGE_SIZE))

  const scopeLabel =
    region === 'all' ? 'TODOS OS POKÉMON' : regionName(Number(region)).toUpperCase()

  return (
    <main
      className="app-shell relative isolate flex h-dvh flex-col overflow-hidden px-4 pt-5"
      style={{ paddingBottom: 'calc(5.5rem + env(safe-area-inset-bottom))' }}
    >
      <DexBackdrop />

      {/* A página inteira ocupa exatamente uma tela e não rola: quem rola é a
          lista, dentro do visor. O teto de altura evita que o aparelho vire uma
          tira comprida em monitor alto — o que sobra fica de folga em volta. */}
      <div className="my-auto flex min-h-0 w-full flex-1 flex-col md:max-h-[46rem]">
        <PokedexShell fill>
          {/* cabeçalho da tela */}
          <div className="mb-3 flex shrink-0 items-baseline justify-between gap-3 border-b border-dex-line pb-2.5">
            <span className="font-pixel text-[10px] text-dex-text">{scopeLabel}</span>
            <span className="font-pixel text-[8px] text-dex-dim">
              {String(filtered.length).padStart(3, '0')} REG.
            </span>
          </div>

          <div className="shrink-0">
            <Suspense fallback={<div className="h-[7.5rem]" />}>
              <PokedexSearch />
            </Suspense>
          </div>

          {/* a lista é a parte elástica do visor: fica com o que sobrar da tela
              e rola sozinha. `min-h-0` porque um filho de flex não encolhe
              abaixo do próprio conteúdo sem isso — e aí quem rolaria era a
              página inteira, que é justamente o que não queremos. */}
          <div className="mt-2.5 min-h-0 flex-1 space-y-1.5 overflow-y-auto border-t border-dex-line pt-2.5">
            {visible.length === 0 ? (
              <p className="py-12 text-center font-pixel text-[9px] leading-relaxed text-dex-dim">
                NENHUM REGISTRO
                {type ? (
                  <>
                    <br />
                    TIPO {(TYPE_LABEL[type] ?? type).toUpperCase()}
                  </>
                ) : null}
              </p>
            ) : (
              visible.map((pokemon) => <DexRow key={pokemon.id} pokemon={pokemon} />)
            )}

            {remaining > 0 && (
              <Link
                href={`/pokedex?${nextParams}`}
                scroll={false}
                className="block rounded-xl border border-dex-line bg-dex-screen-2 py-2.5 text-center font-pixel text-[9px] text-dex-dim transition hover:border-dex-shell/45 hover:text-dex-text"
              >
                ▼ MAIS {Math.min(remaining, PAGE_SIZE)}
              </Link>
            )}
          </div>
        </PokedexShell>
      </div>

      <p className="mt-3 shrink-0 px-1 text-center text-xs text-text-2">
        {pool.length.toLocaleString('pt-BR')} espécies registradas · dados da PokéAPI
      </p>
    </main>
  )
}
