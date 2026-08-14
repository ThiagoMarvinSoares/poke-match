import Image from 'next/image'

import background from '../../public/pokedex-background.png'

/**
 * A moldura de Pokédex atrás das telas da Pokédex.
 *
 * Vai por <Image fill> e não por `background-image`: o arquivo é um PNG de
 * 1,9 MB e assim o Next serve WebP no tamanho de cada tela. Fixo na viewport
 * para não rolar com o conteúdo, e precisa de um ancestral com `isolate` — o
 * fundo opaco do body é pintado depois dos z-index negativos da raiz e cobriria
 * a imagem.
 */
export function DexBackdrop({ veil = false }: { veil?: boolean }) {
  return (
    <>
      <div className="fixed inset-0 -z-10" aria-hidden>
        <Image
          src={background}
          alt=""
          fill
          priority
          placeholder="blur"
          sizes="100vw"
          className="object-cover"
        />
      </div>

      {/* Telas de texto corrido pedem `veil`: a paisagem tem céu claro e nuvens
          brancas, e sobre as nuvens o texto branco cai para 3,4:1. A 80% de
          tinta a foto continua legível como textura e o pior caso sobe para
          4,6:1. As telas do aparelho não precisam — lá o texto mora dentro do
          visor branco. */}
      {veil && <div className="fixed inset-0 -z-10 bg-ink/80" aria-hidden />}
    </>
  )
}
