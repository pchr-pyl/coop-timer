import { NextRequest, NextResponse } from 'next/server'
import { getLogos, setLogos } from '@/lib/store'
import type { Logo } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET() {
  return NextResponse.json(await getLogos())
}

export async function POST(req: NextRequest) {
  const { data, name } = await req.json()
  const logos = await getLogos()
  const newLogo: Logo = {
    id: `logo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    data,
    name,
    order: logos.length,
  }
  await setLogos([...logos, newLogo])
  return NextResponse.json(newLogo)
}

export async function PUT(req: NextRequest) {
  const logos: Logo[] = await req.json()
  await setLogos(logos)
  return NextResponse.json({ ok: true })
}
