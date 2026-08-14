/**
 * Aleatoriedade determinística.
 *
 * O sorteio precisa ser reproduzível: as mesmas respostas têm que devolver
 * sempre o mesmo Pokémon, senão o resultado não é compartilhável nem
 * testável. Então nada de Math.random — a semente sai das próprias respostas.
 */

/** Hash de string em 128 bits (cyrb128), usado como semente. */
function cyrb128(str: string): [number, number, number, number] {
  let h1 = 1779033703
  let h2 = 3144134277
  let h3 = 1013904242
  let h4 = 2773480762

  for (let i = 0; i < str.length; i++) {
    const k = str.charCodeAt(i)
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067)
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233)
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213)
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179)
  }

  return [
    (h3 ^ (h1 >>> 18)) >>> 0,
    (h4 ^ (h2 >>> 22)) >>> 0,
    (h1 ^ (h3 >>> 17)) >>> 0,
    (h2 ^ (h4 >>> 19)) >>> 0,
  ]
}

/** PRNG mulberry32: rápido, determinístico e bom o bastante para sorteio. */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Cria um gerador de 0..1 a partir de qualquer string. */
export function seededRandom(seed: string): () => number {
  const [a, b, c, d] = cyrb128(seed)
  // mistura as quatro palavras para não desprezar parte do hash
  return mulberry32(a ^ b ^ c ^ d)
}
