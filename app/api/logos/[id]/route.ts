import { NextRequest, NextResponse } from 'next/server'
import { getLogos, setLogos } from '@/lib/store'

export const dynamic = 'force-dynamic'

export function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return params.then(({ id }) => {
    const logos = getLogos().filter(l => l.id !== id)
    setLogos(logos.map((l, i) => ({ ...l, order: i })))
    return NextResponse.json({ ok: true })
  })
}
