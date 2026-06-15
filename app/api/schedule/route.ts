import { NextRequest, NextResponse } from 'next/server'
import { readState, setSchedule } from '@/lib/store'
import type { Session } from '@/lib/types'

export const dynamic = 'force-dynamic'

export function GET() {
  return NextResponse.json(readState().schedule)
}

export async function PUT(req: NextRequest) {
  const sessions: Session[] = await req.json()
  setSchedule(sessions)
  return NextResponse.json({ ok: true })
}
