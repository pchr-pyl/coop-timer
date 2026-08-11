import { NextRequest, NextResponse } from 'next/server'
import { mutateTimer, readState, updateTimer } from '@/lib/store'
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
  const safeDuration = typeof duration === 'number' && Number.isFinite(duration)
    ? Math.max(0, Math.floor(duration))
    : undefined
  const safeSeconds = typeof seconds === 'number' && Number.isFinite(seconds)
    ? Math.max(0, Math.floor(seconds))
    : undefined

  const updated = await mutateTimer(timer => {
    switch (action) {
      case 'set':
        return { status: 'idle', duration: safeDuration ?? timer.duration, startTime: null, pausedAt: null, label: typeof label === 'string' ? label.slice(0, 200) : '' }
      case 'start':
        return { status: 'running', duration: safeDuration ?? timer.duration, startTime: new Date().toISOString(), pausedAt: null, label: typeof label === 'string' ? label.slice(0, 200) : timer.label }
      case 'pause':
        return timer.status === 'running' ? { status: 'paused', pausedAt: new Date().toISOString() } : {}
      case 'resume': {
        if (timer.status !== 'paused') return {}
        const remaining = getRemaining(timer)
        return { status: 'running', startTime: new Date(Date.now() - (timer.duration - remaining) * 1000).toISOString(), pausedAt: null }
      }
      case 'stop':
      case 'reset':
        return { status: 'idle', startTime: null, pausedAt: null }
      case 'addTime': {
        const amount = safeSeconds ?? 60
        if (timer.status === 'idle') return { duration: timer.duration + amount }
        const startTime = new Date(new Date(timer.startTime!).getTime() + amount * 1000).toISOString()
        return timer.status === 'paused'
          ? { startTime, pausedAt: new Date(new Date(timer.pausedAt!).getTime() + amount * 1000).toISOString() }
          : { startTime }
      }
      case 'reduceTime': {
        const amount = safeSeconds ?? 60
        if (timer.status === 'idle') return { duration: Math.max(0, timer.duration - amount) }
        const startTime = new Date(new Date(timer.startTime!).getTime() - amount * 1000).toISOString()
        return timer.status === 'paused'
          ? { startTime, pausedAt: new Date(new Date(timer.pausedAt!).getTime() - amount * 1000).toISOString() }
          : { startTime }
      }
      default:
        return {}
    }
  })

  return NextResponse.json({ ...updated, remaining: getRemaining(updated) })
}
