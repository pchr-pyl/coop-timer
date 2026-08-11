import { NextRequest, NextResponse } from 'next/server'
import { readState, setAnnouncement } from '@/lib/store'

export const dynamic = 'force-dynamic'

export async function GET() {
  return NextResponse.json((await readState()).announcement)
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  await setAnnouncement({ message: body.message, type: body.type ?? 'banner', active: true })
  return NextResponse.json({ ok: true })
}

export async function DELETE() {
  await setAnnouncement(null)
  return NextResponse.json({ ok: true })
}
