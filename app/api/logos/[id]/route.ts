import { NextRequest, NextResponse } from 'next/server'
import { getLogos, setLogos } from '@/lib/store'

export const dynamic = 'force-dynamic'

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const logos = await getLogos()
  if (req.nextUrl.searchParams.get('permanent') === 'true') {
    await setLogos(logos.filter(logo => logo.id !== id))
    return NextResponse.json({ ok: true })
  }
  await setLogos(logos.map(logo => logo.id === id ? { ...logo, isArchived: true } : logo))
  return NextResponse.json({ ok: true })
}
