'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState, useTransition } from 'react'

import { TYPE_LABEL } from '@/lib/pokemon-ui'
import { DEFAULT_REGION, REGIONS } from '@/lib/regions'

/**
 * Busca, região e tipo — o menu do aparelho.
 *
 * Região e tipo são <select> nativos em vez de tiras roláveis: são 10 e 18
 * opções, e uma tira horizontal esconde metade delas sem nenhum indício de que
 * existem, além de não ter gesto de arrastar no desktop. O select nativo já
 * traz teclado, leitor de tela e o seletor de roda do celular.
 *
 * O estado real vive na URL: o servidor filtra o dataset e devolve só a página
 * de resultados, então o browser nunca recebe as 1.025 espécies.
 */
export function PokedexSearch() {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const [pending, startTransition] = useTransition()

  const activeType = params.get('tipo') ?? ''
  const activeRegion = params.get('regiao') ?? String(DEFAULT_REGION)
  const [query, setQuery] = useState(params.get('q') ?? '')

  function navigate(mutate: (next: URLSearchParams) => void) {
    const next = new URLSearchParams(params)
    mutate(next)
    next.delete('n')
    startTransition(() => router.replace(`${pathname}?${next}`, { scroll: false }))
  }

  // debounce: só navega quando o usuário para de digitar
  useEffect(() => {
    const current = params.get('q') ?? ''
    if (query === current) return

    const timer = setTimeout(() => {
      const next = new URLSearchParams(params)
      if (query) next.set('q', query)
      else next.delete('q')
      next.delete('n')
      startTransition(() => router.replace(`${pathname}?${next}`, { scroll: false }))
    }, 250)

    return () => clearTimeout(timer)
  }, [query, params, pathname, router])

  const selectClass =
    'dex-select w-full min-w-0 rounded-lg border border-dex-line bg-dex-screen-2 py-2 pl-2.5 pr-6 font-pixel text-[8px] uppercase text-dex-text shadow-[inset_0_1px_2px_rgba(23,35,60,0.06)] outline-none transition focus:border-dex-shell/60'

  return (
    <div className="space-y-2">
      <div className="relative">
        <span
          className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 font-pixel text-[9px] text-dex-dim"
          aria-hidden
        >
          ▶
        </span>

        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="BUSCAR"
          aria-label="Buscar Pokémon pelo nome ou número"
          className="w-full rounded-lg border border-dex-line bg-dex-screen-2 py-2 pl-8 pr-8 font-pixel text-[10px] uppercase text-dex-text shadow-[inset_0_1px_2px_rgba(23,35,60,0.06)] outline-none transition placeholder:text-dex-dim focus:border-dex-shell/60"
        />

        {pending && (
          <span
            className="absolute right-2.5 top-1/2 size-3 -translate-y-1/2 animate-spin rounded-full border-2 border-dex-line border-t-dex-shell"
            aria-hidden
          />
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <select
          value={activeRegion}
          aria-label="Filtrar por região"
          onChange={(event) => navigate((n) => n.set('regiao', event.target.value))}
          className={selectClass}
        >
          {REGIONS.map((region) => (
            <option key={region.gen} value={region.gen}>
              {region.name.toUpperCase()}
            </option>
          ))}
          <option value="all">TODOS OS POKÉMON</option>
        </select>

        <select
          value={activeType}
          aria-label="Filtrar por tipo"
          onChange={(event) =>
            navigate((n) =>
              event.target.value ? n.set('tipo', event.target.value) : n.delete('tipo'),
            )
          }
          className={selectClass}
        >
          <option value="">TODO TIPO</option>
          {Object.entries(TYPE_LABEL).map(([type, label]) => (
            <option key={type} value={type}>
              {label.toUpperCase()}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
