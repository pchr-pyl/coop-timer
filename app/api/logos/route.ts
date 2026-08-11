import { NextRequest, NextResponse } from 'next/server'
import { addLogo, getLogos, setLogos } from '@/lib/store'
import type { Logo } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET() {
  return NextResponse.json(await getLogos())
}

export async function POST(req: NextRequest) {
  try {
    const { data, name } = await req.json()
    if (typeof data !== 'string' || !data.startsWith('data:image/') || data.length > 900_000) {
      return NextResponse.json({ error: 'ไฟล์ภาพไม่ถูกต้องหรือมีขนาดใหญ่เกินไป' }, { status: 400 })
    }
    const newLogo = await addLogo(data, typeof name === 'string' ? name.slice(0, 120) : 'โลโก้')
    return NextResponse.json(newLogo)
  } catch {
    return NextResponse.json({ error: 'ไม่สามารถบันทึกโลโก้ได้ กรุณาลองใหม่' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  const logos: Logo[] = await req.json()
  await setLogos(logos)
  return NextResponse.json({ ok: true })
}
