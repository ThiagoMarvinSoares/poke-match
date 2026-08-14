import type { Metadata, Viewport } from 'next'
import { Outfit, Press_Start_2P } from 'next/font/google'

import { TabBar } from '@/components/TabBar'
import './globals.css'

const outfit = Outfit({
  variable: '--font-outfit',
  subsets: ['latin'],
  display: 'swap',
})

// só para números, rótulos curtos e a lista do Pokédex — em texto corrido
// uma fonte pixelada de largura fixa vira parede
const pressStart = Press_Start_2P({
  variable: '--font-pixel',
  weight: '400',
  subsets: ['latin'],
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Pokématch — seu parceiro inicial',
  description:
    'Responda trinta perguntas sobre você e descubra qual Pokémon combina com a sua personalidade.',
}

export const viewport: Viewport = {
  themeColor: '#0a0a10',
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="pt-BR" className={`${outfit.variable} ${pressStart.variable} h-full`}>
      <body className="min-h-full font-sans">
        {/* Sem coluna e sem padding aqui de propósito: cada tela decide a sua
            largura (`app-shell` nas que são coluna de celular, nada na abertura,
            que é de tela cheia) e o seu respiro para a tab bar fixa. Quando isto
            era `min-h-dvh pb-24`, toda página passava a medir uma tela mais 6rem
            e ganhava barra de rolagem sem ter conteúdo para rolar. */}
        {children}
        <TabBar />
      </body>
    </html>
  )
}
