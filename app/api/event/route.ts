import { NextRequest, NextResponse } from 'next/server'
import { readState, updateEvent } from '@/lib/store'

export const dynamic = 'force-dynamic'

export function GET() {
  return NextResponse.json(readState().event)
}

export async function PUT(req: NextRequest) {
  const body = await req.json()
  updateEvent(body)
  return NextResponse.json({ ok: true })
}
