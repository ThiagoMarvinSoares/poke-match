import type { CSSProperties, ReactNode } from 'react'

/**
 * Um glifo por tipo, todos em 24×24 e em `currentColor`.
 *
 * São silhuetas sem detalhe interno de propósito: o tamanho de uso é 12–14px,
 * e nesse tamanho qualquer linha dentro da forma vira sujeira. O rótulo do tipo
 * anda sempre ao lado, então o ícone é reforço visual, não a informação.
 */
const GLYPH: Record<string, ReactNode> = {
  normal: (
    <>
      <circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="12" r="2.4" />
    </>
  ),
  fire: (
    <path d="M12 2.2c.7 2.4 2.1 3.7 3.4 5.1 1.5 1.7 2.4 3.3 2.4 5.4a5.8 5.8 0 0 1-11.6 0c0-2.5 1.3-3.9 2.8-5.6C10.4 5.5 11.5 4.1 12 2.2Z" />
  ),
  water: (
    <path d="M12 2.4c3.8 4.4 6.2 7.4 6.2 10.4a6.2 6.2 0 0 1-12.4 0c0-3 2.4-6 6.2-10.4Z" />
  ),
  electric: <path d="M13.9 2 6.2 13.4h4.5L9.3 22l8.5-12.6h-5L13.9 2Z" />,
  grass: (
    <path d="M21 3c-9.4.5-16.6 5.2-16.6 12.6 0 1.7.4 3.3 1.2 4.7C8.8 14.5 13 10.2 19 7.8c-5 3-8.8 7.6-10.7 13C16.7 20.2 21 12.7 21 3Z" />
  ),
  ice: (
    <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M12 3.5v17M4.6 7.8l14.8 8.4M19.4 7.8 4.6 16.2" />
      <path d="M9.6 5.4 12 7.2l2.4-1.8M9.6 18.6 12 16.8l2.4 1.8" strokeWidth="1.6" />
    </g>
  ),
  fighting: (
    <path d="M10.4 5.5h4.2A5.6 5.6 0 0 1 20.2 11v3.4a3.6 3.6 0 0 1-3.6 3.6h-6.2a3.6 3.6 0 0 1-3.6-3.6v-1.2H5.6a1.9 1.9 0 0 1 0-3.8h1.2v-.3a3.6 3.6 0 0 1 3.6-3.6Z" />
  ),
  poison: (
    <>
      <path d="M11.4 6.6c3 3.5 5 5.9 5 8.3a5 5 0 0 1-10 0c0-2.4 2-4.8 5-8.3Z" />
      <circle cx="18.4" cy="7" r="2.2" />
      <circle cx="14.8" cy="3.6" r="1.4" />
    </>
  ),
  ground: (
    <>
      <path d="M5 14.4c2.3-4.6 4.8-7 7-7s4.7 2.4 7 7Z" />
      <rect x="3" y="16.4" width="18" height="2.6" rx="1.3" />
    </>
  ),
  flying: (
    <path d="M21.4 5.4c-4.8.5-8.7 2.3-11.6 5L3 17.6c5 .7 9.3-.9 12.6-4.2 2.4-2.4 4.6-4.8 5.8-8Z" />
  ),
  psychic: (
    <>
      <path
        d="M3.4 12S6.9 6.8 12 6.8 20.6 12 20.6 12 17.1 17.2 12 17.2 3.4 12 3.4 12Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <circle cx="12" cy="12" r="2.4" />
    </>
  ),
  bug: (
    <>
      <ellipse cx="12" cy="14.6" rx="5" ry="5.8" />
      <circle cx="12" cy="7.4" r="3" />
      <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <path d="M10.2 5 8 2.8M13.8 5 16 2.8" />
      </g>
    </>
  ),
  rock: <path d="M6.6 5.4h8.6l4.4 5.6-6.9 8.2-7.3-2.7L4 9.6Z" />,
  ghost: (
    <path d="M12 3.4A7.6 7.6 0 0 0 4.4 11v9.2l2.5-2.1 2.5 2.1 2.6-2.1 2.5 2.1 2.5-2.1.6.5V11A7.6 7.6 0 0 0 12 3.4Z" />
  ),
  dragon: (
    <>
      <path d="M12 3.4 16.4 12 12 20.6 7.6 12Z" />
      <path d="M7.4 12 2.6 7.8v8.4ZM16.6 12l4.8-4.2v8.4Z" />
    </>
  ),
  dark: (
    <path d="M14.8 3.2A9.2 9.2 0 1 0 20.9 15 7.4 7.4 0 0 1 14.8 3.2Z" />
  ),
  steel: (
    <g fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 3.2 19 7.4v9.2L12 20.8 5 16.6V7.4Z" />
      <circle cx="12" cy="12" r="3" />
    </g>
  ),
  fairy: <path d="M12 2c1 4.6 3.4 7 8 8-4.6 1-7 3.4-8 8-1-4.6-3.4-7-8-8 4.6-1 7-3.4 8-8Z" />,
}

export function TypeIcon({
  type,
  className,
  style,
}: {
  type: string
  className?: string
  style?: CSSProperties
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      style={style}
      aria-hidden
    >
      {GLYPH[type] ?? GLYPH.normal}
    </svg>
  )
}
