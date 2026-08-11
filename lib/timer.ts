import type { TimerData } from './types'

export function getRemaining(timer: TimerData): number {
  if (timer.status === 'idle') return timer.duration
  if (timer.status === 'finished') return 0
  const start = timer.startTime ? new Date(timer.startTime).getTime() : Number.NaN
  if (!Number.isFinite(start)) return Math.max(0, timer.duration)
  if (timer.status === 'paused') {
    const paused = timer.pausedAt ? new Date(timer.pausedAt).getTime() : Number.NaN
    if (!Number.isFinite(paused)) return Math.max(0, timer.duration)
    return Math.max(0, timer.duration - Math.floor((paused - start) / 1000))
  }
  return Math.max(0, timer.duration - Math.floor((Date.now() - start) / 1000))
}

export function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  return [
    String(h).padStart(2, '0'),
    String(m).padStart(2, '0'),
    String(s).padStart(2, '0'),
  ].join(':')
}
