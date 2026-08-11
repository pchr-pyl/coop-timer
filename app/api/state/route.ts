import { NextResponse } from 'next/server'
import { getLogosRevision, mutateTimer, readState } from '@/lib/store'
import { getRemaining } from '@/lib/timer'
import type { StateResponse } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET() {
  const state = await readState()
  let timer = state.timer
  let remaining = getRemaining(timer)

  // auto-finish if running and time is up
  if (timer.status === 'running' && remaining === 0) {
    timer = await mutateTimer(() => ({ status: 'finished' }))
    remaining = 0
  }

  const schedule = state.schedule.filter(session => !session.isArchived)
  const activeIdx = schedule.findIndex(s => s.isActive)
  const currentSession = activeIdx >= 0 ? schedule[activeIdx] : null
  const nextSession = activeIdx >= 0 && activeIdx < schedule.length - 1
    ? schedule[activeIdx + 1]
    : null

  const response: StateResponse = {
    event: state.event,
    timer: { ...timer, remaining },
    schedule,
    announcement: state.announcement,
    logos: [],
    logosRevision: await getLogosRevision(),
    currentSession,
    nextSession,
  }

  return NextResponse.json(response)
}
