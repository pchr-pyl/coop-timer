import { NextRequest, NextResponse } from 'next/server'
import { readState, updateTimer } from '@/lib/store'
import { getRemaining } from '@/lib/timer'

export const dynamic = 'force-dynamic'

export function GET() {
  const { timer } = readState()
  return NextResponse.json({ ...timer, remaining: getRemaining(timer) })
}

export async function POST(req: NextRequest) {
  const { action, seconds, duration, label } = await req.json()
  const { timer } = readState()

  switch (action) {
    case 'set': {
      updateTimer({ status: 'idle', duration: duration ?? timer.duration, startTime: null, pausedAt: null, label: label ?? '' })
      break
    }
    case 'start': {
      const d = duration ?? timer.duration
      updateTimer({
        status: 'running',
        duration: d,
        startTime: new Date().toISOString(),
        pausedAt: null,
        label: label ?? timer.label,
      })
      break
    }
    case 'pause': {
      if (timer.status !== 'running') break
      updateTimer({ status: 'paused', pausedAt: new Date().toISOString() })
      break
    }
    case 'resume': {
      if (timer.status !== 'paused') break
      const remaining = getRemaining(timer)
      const newStart = new Date(Date.now() - (timer.duration - remaining) * 1000).toISOString()
      updateTimer({ status: 'running', startTime: newStart, pausedAt: null })
      break
    }
    case 'stop':
    case 'reset': {
      updateTimer({ status: 'idle', startTime: null, pausedAt: null })
      break
    }
    case 'addTime': {
      const s = seconds ?? 60
      if (timer.status === 'idle') {
        updateTimer({ duration: timer.duration + s })
      } else {
        // move startTime forward by s seconds (less elapsed time)
        const start = new Date(timer.startTime!).getTime()
        const newStart = new Date(start + s * 1000).toISOString()
        updateTimer({ startTime: newStart })
        if (timer.status === 'paused') {
          const paused = new Date(timer.pausedAt!).getTime()
          updateTimer({ pausedAt: new Date(paused + s * 1000).toISOString() })
        }
      }
      break
    }
    case 'reduceTime': {
      const s = seconds ?? 60
      if (timer.status === 'idle') {
        updateTimer({ duration: Math.max(0, timer.duration - s) })
      } else {
        const start = new Date(timer.startTime!).getTime()
        const newStart = new Date(start - s * 1000).toISOString()
        updateTimer({ startTime: newStart })
        if (timer.status === 'paused') {
          const paused = new Date(timer.pausedAt!).getTime()
          updateTimer({ pausedAt: new Date(paused - s * 1000).toISOString() })
        }
      }
      break
    }
  }

  const updated = readState().timer
  return NextResponse.json({ ...updated, remaining: getRemaining(updated) })
}
