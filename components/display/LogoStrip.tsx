'use client'

import Image from 'next/image'
import type { Logo } from '@/lib/types'

interface Props { logos: Logo[] }

export default function LogoStrip({ logos }: Props) {
  if (!logos.length) {
    return (
      <div className="flex items-center gap-2">
        <div className="w-10 h-10 rounded-lg flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg, #F37321, #7B5AA6)' }}>
          <span className="text-white font-black text-lg">WU</span>
        </div>
      </div>
    )
  }
  return (
    <div className="flex items-center gap-5">
      {logos.map(logo => (
        <div key={logo.id} className="h-12 flex items-center">
          <Image
            src={logo.data}
            alt={logo.name}
            width={100}
            height={48}
            className="object-contain max-h-12 w-auto"
            unoptimized
          />
        </div>
      ))}
    </div>
  )
}
