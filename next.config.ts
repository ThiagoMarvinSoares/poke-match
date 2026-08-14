import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  images: {
    // A partir do Next 16 a qualidade usada precisa estar nesta lista. 90 é para
    // a foto do hero: ela cobre a tela inteira e é quase toda céu, onde a
    // compressão em 75 deixa faixas visíveis no degradê.
    qualities: [75, 90],
  },
}

export default nextConfig
