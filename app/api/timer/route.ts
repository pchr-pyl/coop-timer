import { NextRequest, NextResponse } from 'next/server'
import { readState, updateTimer } from '@/lib/store'
import { getRemaining } from '@/lib/timer'

export const dynamic = 'force-dynamic'

export async function GET() {
  const { timer } = await readState()
  if (timer.status === 'running' && getRemaining(timer) === 0) {
    await updateTimer({ status: 'finished' })
  }
  const updated = (await readState()).timer
  return NextResponse.json({ ...updated, remaining: getRemaining(updated) })
}

export async function POST(req: NextRequest) {
  const { action, seconds, duration, label } = await req.json()
  const { timer } = await readState()
  const safeDuration = typeof duration === 'number' && Number.isFinite(duration)
    ? Math.max(0, Math.floor(duration))
    : undefined
  const safeSeconds = typeof seconds === 'number' && Number.isFinite(seconds)
    ? Math.max(0, Math.floor(seconds))
    : undefined

  switch (action) {
    case 'set': {
      await updateTimer({ status: 'idle', duration: safeDuration ?? timer.duration, startTime: null, pausedAt: null, label: typeof label === 'string' ? label.slice(0, 200) : '' })
      break
    }
    case 'start': {
      const d = safeDuration ?? timer.duration
      await updateTimer({
        status: 'running',
        duration: d,
        startTime: new Date().toISOString(),
        pausedAt: null,
        label: typeof label === 'string' ? label.slice(0, 200) : timer.label,
      })
      break
    }
    case 'pause': {
      if (timer.status !== 'running') break
      await updateTimer({ status: 'paused', pausedAt: new Date().toISOString() })
      break
    }
    case 'resume': {
      if (timer.status !== 'paused') break
      const remaining = getRemaining(timer)
      const newStart = new Date(Date.now() - (timer.duration - remaining) * 1000).toISOString()
      await updateTimer({ status: 'running', startTime: newStart, pausedAt: null })
      break
    }
    case 'stop':
    case 'reset': {
      await updateTimer({ status: 'idle', startTime: null, pausedAt: null })
      break
    }
    case 'addTime': {
      const s = safeSeconds ?? 60
      if (timer.status === 'idle') {
        await updateTimer({ duration: timer.duration + s })
      } else {
        // move startTime forward by s seconds (less elapsed time)
        const start = new Date(timer.startTime!).getTime()
        const newStart = new Date(start + s * 1000).toISOString()
        await updateTimer({ startTime: newStart })
        if (timer.status === 'paused') {
          const paused = new Date(timer.pausedAt!).getTime()
          await updateTimer({ pausedAt: new Date(paused + s * 1000).toISOString() })
        }
      }
      break
    }
    case 'reduceTime': {
      const s = safeSeconds ?? 60
      if (timer.status === 'idle') {
        await updateTimer({ duration: Math.max(0, timer.duration - s) })
      } else {
        const start = new Date(timer.startTime!).getTime()
        const newStart = new Date(start - s * 1000).toISOString()
        await updateTimer({ startTime: newStart })
        if (timer.status === 'paused') {
          const paused = new Date(timer.pausedAt!).getTime()
          await updateTimer({ pausedAt: new Date(paused - s * 1000).toISOString() })
        }
      }
      break
    }
  }

  const updated = (await readState()).timer
  return NextResponse.json({ ...updated, remaining: getRemaining(updated) })
}
