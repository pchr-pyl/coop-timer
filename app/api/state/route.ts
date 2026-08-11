import { NextResponse } from 'next/server'
import { readState, updateTimer } from '@/lib/store'
import { getRemaining } from '@/lib/timer'
import type { StateResponse } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET() {
  const state = await readState()
  const remaining = getRemaining(state.timer)

  // auto-finish if running and time is up
  if (state.timer.status === 'running' && remaining === 0) {
    await updateTimer({ status: 'finished' })
  }

  const activeIdx = state.schedule.findIndex(s => s.isActive)
  const currentSession = activeIdx >= 0 ? state.schedule[activeIdx] : null
  const nextSession = activeIdx >= 0 && activeIdx < state.schedule.length - 1
    ? state.schedule[activeIdx + 1]
    : null

  const response: StateResponse = {
    event: state.event,
    timer: { ...state.timer, remaining },
    schedule: state.schedule,
    announcement: state.announcement,
    logos: state.logos,
    currentSession,
    nextSession,
  }

  return NextResponse.json(response)
}
