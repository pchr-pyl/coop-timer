import { NextRequest, NextResponse } from 'next/server'
import { getLogos, setLogos } from '@/lib/store'

export const dynamic = 'force-dynamic'

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const logos = (await getLogos()).filter(l => l.id !== id)
  await setLogos(logos.map((l, i) => ({ ...l, order: i })))
  return NextResponse.json({ ok: true })
}
