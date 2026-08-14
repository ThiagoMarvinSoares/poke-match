import Image from 'next/image'

import red from '../../public/red.gif'

/** O treinador de boné vermelho: avatar do perfil e ícone da aba. */
export function TrainerAvatar({ className }: { className?: string }) {
  return (
    <Image
      src={red}
      alt=""
      aria-hidden
      // `unoptimized` porque o otimizador entrega um quadro só: o Red aqui é
      // animado, e a animação é o motivo de ser um GIF e não um PNG.
      //
      // Ele roda uma volta e congela no último quadro — o public/red.gif teve o
      // bloco NETSCAPE2.0 (o que manda repetir para sempre) removido do arquivo,
      // então quem para a animação é o próprio GIF, sem timer nem JS. Cada
      // montagem do componente recomeça do primeiro quadro.
      unoptimized
      // O sprite é vertical (393×498) e os dois usos são quadrados. `cover` a
      // partir do topo enquadra da cabeça ao tronco, que é o que se lê em 28px;
      // `contain` deixaria o boneco inteiro pequeno demais no meio da aba.
      // arredondado por padrão: o GIF é opaco (fundo branco) e um quadrado
      // branco na tab bar escura fica duro
      className={`rounded-full object-cover object-top ${className ?? ''}`}
    />
  )
}
