import { NextRequest, NextResponse } from 'next/server'
import { readState, setSchedule } from '@/lib/store'
import type { Session } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET() {
  return NextResponse.json((await readState()).schedule)
}

export async function PUT(req: NextRequest) {
  const sessions: Session[] = await req.json()
  await setSchedule(sessions)
  return NextResponse.json({ ok: true })
}
