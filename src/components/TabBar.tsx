'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { Pokeball } from '@/components/Pokeball'
import { TrainerAvatar } from '@/components/TrainerAvatar'

const TABS = [
  { href: '/', label: 'Início', icon: Pokeball },
  { href: '/pokedex', label: 'Pokédex', icon: DexIcon },
  { href: '/perfil', label: 'Perfil', icon: TrainerAvatar },
] as const

export function TabBar() {
  const pathname = usePathname()

  // o quiz e a revelação são telas cheias — barra atrapalharia
  if (pathname === '/quiz' || pathname === '/resultado') return null

  return (
    <nav className="tab-bar fixed inset-x-0 bottom-0 z-50 border-t-[3px] border-white/85">
      <div className="app-shell flex items-stretch">
        {TABS.map(({ href, label, icon: Icon }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href)

          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className="group relative flex flex-1 flex-col items-center gap-1.5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
            >
              {/* os ícones são coloridos nos dois estados, como as peças de
                  verdade; quem marca a aba ativa é o traço amarelo — amarelo
                  sobre vermelho, que é o par do logo */}
              <span
                className={`absolute top-0 h-[3px] w-9 rounded-b-full bg-accent transition-opacity ${
                  active ? 'opacity-100' : 'opacity-0'
                }`}
                aria-hidden
              />

              <Icon
                className={`size-7 transition duration-200 ${
                  active
                    ? 'scale-105 drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]'
                    : 'opacity-80 grayscale-[0.25] group-hover:opacity-100 group-hover:grayscale-0'
                }`}
              />

              <span
                className={`text-[11px] font-semibold drop-shadow-[0_1px_1px_rgba(80,10,6,0.55)] transition-colors ${
                  active ? 'text-white' : 'text-white/75 group-hover:text-white'
                }`}
              >
                {label}
              </span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

/** O aparelho fechado: carcaça vermelha, lente azul e a fenda do visor. */
function DexIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <defs>
        <linearGradient id="dex-icon-shell" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f4695c" />
          <stop offset="100%" stopColor="#a01f1a" />
        </linearGradient>
        <radialGradient id="dex-icon-lens" cx="34%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#bfe6ff" />
          <stop offset="55%" stopColor="#2f7fd0" />
          <stop offset="100%" stopColor="#14406e" />
        </radialGradient>
      </defs>

      {/* em 28px só sobrevivem três formas: carcaça, lente e visor */}
      <rect x="3" y="2.5" width="18" height="19" rx="4.5" fill="url(#dex-icon-shell)" />
      <circle
        cx="8"
        cy="7.4"
        r="3.1"
        fill="url(#dex-icon-lens)"
        stroke="#ffffff"
        strokeWidth="1.1"
      />
      <circle cx="14.4" cy="6.4" r="1.2" fill="#ffd34d" />
      <rect x="5.8" y="12.4" width="12.4" height="7" rx="1.8" fill="#f2f7fd" />
      <g fill="#8ba3c4">
        <rect x="7.4" y="14.2" width="9.2" height="1.3" rx="0.65" />
        <rect x="7.4" y="16.6" width="6.4" height="1.3" rx="0.65" />
      </g>
    </svg>
  )
}
