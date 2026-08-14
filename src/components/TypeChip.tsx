import { TYPE_LABEL, typeChipStyle } from '@/lib/pokemon-ui'
import { TypeIcon } from '@/components/TypeIcon'

/**
 * O chip de tipo das superfícies claras — a tela do Pokédex.
 *
 * Difere do `TypeBadge` só na paleta: lá o fundo é escuro e a cor do tipo pode
 * aparecer crua; aqui ela precisa ser puxada para a tinta para o texto ficar
 * legível no papel do LCD.
 */
export function TypeChip({ type, size = 'md' }: { type: string; size?: 'sm' | 'md' }) {
  const small = size === 'sm'

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-semibold ${
        small ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
      }`}
      style={typeChipStyle(type)}
    >
      <TypeIcon type={type} className={small ? 'size-2.5' : 'size-3'} />
      {TYPE_LABEL[type] ?? type}
    </span>
  )
}
