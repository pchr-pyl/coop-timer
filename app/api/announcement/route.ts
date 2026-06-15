import { NextRequest, NextResponse } from 'next/server'
import { readState, setAnnouncement } from '@/lib/store'

export const dynamic = 'force-dynamic'

export function GET() {
  return NextResponse.json(readState().announcement)
}

export async function POST(req: NextRequest) {
  const body = await req.json()
  setAnnouncement({ message: body.message, type: body.type ?? 'banner', active: true })
  return NextResponse.json({ ok: true })
}

export function DELETE() {
  setAnnouncement(null)
  return NextResponse.json({ ok: true })
}
