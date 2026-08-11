import { NextRequest, NextResponse } from 'next/server'
import { readState, updateEvent } from '@/lib/store'

export const dynamic = 'force-dynamic'

export async function GET() {
  return NextResponse.json((await readState()).event)
}

export async function PUT(req: NextRequest) {
  const body = await req.json()
  await updateEvent(body)
  return NextResponse.json({ ok: true })
}
