'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import type { StateResponse } from '@/lib/types'
import { getRemaining } from '@/lib/timer'
import AnnouncementOverlay from '@/components/display/AnnouncementOverlay'
import StatusBadge from '@/components/display/StatusBadge'

function fmt(s: number) {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60
  return [h, m, ss].map(n => String(n).padStart(2, '0')).join(':')
}

export default function ViewerPage() {
  const [state, setState] = useState<StateResponse | null>(null)
  const [remaining, setRemaining] = useState(0)
  const stateRef = useRef<StateResponse | null>(null)
  const [origin, setOrigin] = useState('')

  useEffect(() => {
    const id = window.setTimeout(() => setOrigin(window.location.origin), 0)
    return () => window.clearTimeout(id)
  }, [])

  const fetchState = useCallback(async () => {
    try {
      const response = await fetch('/api/state', { cache: 'no-store' })
      if (!response.ok) throw new Error('Unable to refresh event state')
      const data: StateResponse = await response.json()
      setState(data)
      stateRef.current = data
      setRemaining(getRemaining(data.timer))
    } catch {}
  }, [])

  useEffect(() => {
    const initialFetch = window.setTimeout(fetchState, 0)
    const id = setInterval(fetchState, 5000)
    return () => {
      window.clearTimeout(initialFetch)
      clearInterval(id)
    }
  }, [fetchState])

  useEffect(() => {
    if (state?.timer.status !== 'running') return
    let timeout: ReturnType<typeof setTimeout>
    const tick = () => {
      if (stateRef.current) setRemaining(getRemaining(stateRef.current.timer))
      timeout = setTimeout(tick, 1_000 - (Date.now() % 1_000) + 15)
    }
    tick()
    return () => clearTimeout(timeout)
  }, [state?.timer.status, state?.timer.startTime])

  const s = state
  const timerStatus = s?.timer.status ?? 'idle'
  const pct = s && s.timer.duration > 0
    ? Math.max(0, Math.min(100, ((s.timer.duration - remaining) / s.timer.duration) * 100))
    : 0

  return (
    <div className="min-h-screen pb-8" style={{ background: '#F8FAFC', fontFamily: 'var(--font-sans)' }}>
      {/* Header */}
      <div className="text-white px-5 pt-safe pb-6"
        style={{ background: 'linear-gradient(135deg, #0A1628 0%, #1a2d4a 100%)' }}>
        <div className="pt-4 pb-2">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-6 h-6 rounded flex items-center justify-center text-xs font-black"
              style={{ background: '#F37321' }}>WU</div>
            <span className="text-white/50 text-xs">ผู้เข้าร่วม</span>
          </div>
          <h1 className="text-lg font-bold leading-snug text-white">
            {s?.event.name ?? 'Event Timer'}
          </h1>
          {s?.event.subtitle && <p className="text-sm text-white/60 mt-0.5">{s.event.subtitle}</p>}
          <div className="flex flex-col gap-0.5 mt-2 text-white/50 text-xs">
            {s?.event.date && <span>📅 {s.event.date}</span>}
            {s?.event.venue && <span>📍 {s.event.venue}</span>}
          </div>
        </div>
      </div>

      <div className="px-4 -mt-3 space-y-3">
        {/* Timer card */}
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <div className="mb-3">
            <StatusBadge status={timerStatus} />
          </div>
          <div className="text-center">
            <div
              className="font-mono font-black tabular-nums leading-none"
              style={{
                fontSize: 'clamp(3.5rem, 20vw, 6rem)',
                color: timerStatus === 'finished' ? '#DC2626' : timerStatus === 'paused' ? '#F59E0B' : '#0A1628',
              }}
            >
              {fmt(remaining)}
            </div>
            {timerStatus !== 'idle' && (
              <div className="mt-3">
                <div className="h-2 rounded-full overflow-hidden" style={{ background: '#F1F5F9' }}>
                  <div className="h-full rounded-full transition-all duration-1000"
                    style={{ width: `${pct}%`, background: 'linear-gradient(to right, #F37321, #7B5AA6)' }} />
                </div>
                <p className="text-xs text-gray-400 mt-1">{Math.round(pct)}%</p>
              </div>
            )}
          </div>
        </div>

        {/* Current session */}
        {s?.currentSession && (
          <div className="hidden bg-white rounded-2xl shadow-sm p-4 border-l-4" style={{ borderColor: '#F37321' }}>
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1">กิจกรรมปัจจุบัน</p>
            <p className="font-bold text-gray-900 text-base">{s.currentSession.name}</p>
            <p className="text-sm text-gray-500 mt-0.5">
              {s.currentSession.startTime} – {s.currentSession.endTime} น.
            </p>
            {s.currentSession.description && (
              <p className="text-sm text-gray-400 mt-1">{s.currentSession.description}</p>
            )}
          </div>
        )}

        {/* Next session */}
        {s?.nextSession && (
          <div className="hidden bg-white rounded-2xl shadow-sm p-4 border-l-4" style={{ borderColor: '#7B5AA6' }}>
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1">ถัดไป</p>
            <p className="font-semibold text-gray-900">{s.nextSession.name}</p>
            <p className="text-sm text-gray-500">{s.nextSession.startTime} น.</p>
          </div>
        )}

        {/* Schedule */}
        {s?.schedule && s.schedule.length > 0 && (
          <div className="hidden bg-white rounded-2xl shadow-sm p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">ตารางกิจกรรม</p>
            <div className="space-y-2.5">
              {s.schedule.map(sess => (
                <div key={sess.id}
                  className={`flex items-start gap-3 ${sess.isActive ? 'opacity-100' : 'opacity-60'}`}>
                  <div className="w-0.5 h-full min-h-[2.5rem] rounded-full flex-shrink-0 mt-0.5"
                    style={{ background: sess.isActive ? '#F37321' : '#E2E8F0' }} />
                  <div className="flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className={`text-sm font-medium ${sess.isActive ? 'text-gray-900' : 'text-gray-600'}`}
                        style={sess.isActive ? { color: '#F37321' } : {}}>
                        {sess.name}
                        {sess.isActive && <span className="ml-2 text-xs text-green-600 font-bold">● ปัจจุบัน</span>}
                      </p>
                      <p className="text-xs text-gray-400 flex-shrink-0">{sess.startTime}</p>
                    </div>
                    {sess.description && <p className="text-xs text-gray-400 mt-0.5">{sess.description}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* QR for display screen */}
        {origin && (
          <div className="bg-white rounded-2xl shadow-sm p-4 text-center">
            <p className="text-xs text-gray-400 mb-3">จอแสดงผลหลัก</p>
            <div className="flex justify-center">
              <QRCodeSVG value={origin} size={100} fgColor="#0A1628" />
            </div>
            <p className="text-xs text-gray-300 mt-2 break-all">{origin}</p>
          </div>
        )}
      </div>

      <AnnouncementOverlay announcement={s?.announcement ?? null} />
    </div>
  )
}
