'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import Image from 'next/image'
import type { Logo, StateResponse, TimerData } from '@/lib/types'
import { getRemaining } from '@/lib/timer'

function fmt(s: number) {
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = s % 60
  if (h > 0) return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(ss).padStart(2,'0')}`
  return `${String(m).padStart(2,'0')}:${String(ss).padStart(2,'0')}`
}

function getOptimisticTimer(timer: TimerData, body: Record<string, unknown>): TimerData {
  const action = body.action
  const duration = typeof body.duration === 'number' && Number.isFinite(body.duration)
    ? Math.max(0, Math.floor(body.duration))
    : timer.duration
  const seconds = typeof body.seconds === 'number' && Number.isFinite(body.seconds)
    ? Math.max(0, Math.floor(body.seconds))
    : 60
  const now = new Date().toISOString()

  switch (action) {
    case 'set': return { ...timer, status: 'idle', duration, startTime: null, pausedAt: null, label: typeof body.label === 'string' ? body.label : '' }
    case 'start': return { ...timer, status: 'running', duration, startTime: now, pausedAt: null, label: typeof body.label === 'string' ? body.label : timer.label }
    case 'pause': return timer.status === 'running' ? { ...timer, status: 'paused', pausedAt: now } : timer
    case 'resume': {
      if (timer.status !== 'paused') return timer
      const remaining = getRemaining(timer)
      return { ...timer, status: 'running', startTime: new Date(Date.now() - (timer.duration - remaining) * 1000).toISOString(), pausedAt: null }
    }
    case 'reset':
    case 'stop': return { ...timer, status: 'idle', startTime: null, pausedAt: null }
    case 'addTime': {
      if (timer.status === 'idle') return { ...timer, duration: timer.duration + seconds }
      const startTime = new Date(new Date(timer.startTime!).getTime() + seconds * 1000).toISOString()
      return timer.status === 'paused'
        ? { ...timer, startTime, pausedAt: new Date(new Date(timer.pausedAt!).getTime() + seconds * 1000).toISOString() }
        : { ...timer, startTime }
    }
    case 'reduceTime': {
      if (timer.status === 'idle') return { ...timer, duration: Math.max(0, timer.duration - seconds) }
      const startTime = new Date(new Date(timer.startTime!).getTime() - seconds * 1000).toISOString()
      return timer.status === 'paused'
        ? { ...timer, startTime, pausedAt: new Date(new Date(timer.pausedAt!).getTime() - seconds * 1000).toISOString() }
        : { ...timer, startTime }
    }
    default: return timer
  }
}

/* ── clock helpers (no hooks — called inside useEffect) ─ */
const DAYS   = ['อาทิตย์','จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์']
const MONTHS = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน',
                'กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม']

function formatClock(d: Date) {
  const p = (n: number) => String(n).padStart(2, '0')
  return {
    timeStr: `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`,
    dateStr: `วัน${DAYS[d.getDay()]}ที่ ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear() + 543}`,
  }
}

/* ── static assets ───────────────────────────────────── */
const STATUS_LABEL: Record<string, string> = {
  running: 'กำลังดำเนินการ',
  paused:  'หยุดชั่วคราว',
  finished:'หมดเวลา',
  idle:    'รอเริ่มต้น',
}

const DEFAULT_LOGOS = [
  { src: '/logo-mhesi.png',  alt: 'กระทรวงอุดมศึกษา' },
  { src: '/logo-wu.png',     alt: 'มหาวิทยาลัยวลัยลักษณ์' },
  { src: '/logo-hednet.jpg', alt: 'HEDNet' },
]

/* ══════════════════════════════════════════════════════
   MAIN COMPONENT
══════════════════════════════════════════════════════ */
export default function DisplayPage() {
  const [state, setState]       = useState<StateResponse | null>(null)
  const [displayLogos, setDisplayLogos] = useState<Logo[] | null>(null)
  const [remaining, setRemaining] = useState(0)
  const [clock, setClock]       = useState({ timeStr: '--:--:--', dateStr: '' })
  const [customMin, setCustomMin] = useState(5)
  const stateRef = useRef<StateResponse | null>(null)
  const timerRequestQueue = useRef(Promise.resolve())
  const timerRequestVersion = useRef(0)
  const pendingTimerRequests = useRef(0)
  const remainingAnchor = useRef({ seconds: 0, at: 0 })

  const anchorRemaining = useCallback((seconds: number) => {
    const safeSeconds = Math.max(0, Math.floor(seconds))
    remainingAnchor.current = { seconds: safeSeconds, at: performance.now() }
    setRemaining(safeSeconds)
  }, [])

  const getAnchoredRemaining = useCallback(() => {
    if (stateRef.current?.timer.status !== 'running') return remainingAnchor.current.seconds
    const elapsed = Math.floor((performance.now() - remainingAnchor.current.at) / 1000)
    return Math.max(0, remainingAnchor.current.seconds - elapsed)
  }, [])

  /* clock */
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>
    const tick = () => {
      setClock(formatClock(new Date()))
      timeout = setTimeout(tick, 1_000 - (Date.now() % 1_000) + 15)
    }
    tick()
    return () => clearTimeout(timeout)
  }, [])

  /* poll state */
  const fetchState = useCallback(async () => {
    // A polling response can have been produced before a button click.  Never
    // let it replace the value the operator has just chosen.
    const requestVersion = timerRequestVersion.current
    try {
      const response = await fetch('/api/state', { cache: 'no-store' })
      if (!response.ok) throw new Error('Unable to refresh event state')
      const data: StateResponse = await response.json()
      if (pendingTimerRequests.current > 0 || requestVersion !== timerRequestVersion.current) return
      setState(data)
      stateRef.current = data
      anchorRemaining(data.timer.remaining)
    } catch {}
  }, [anchorRemaining])

  const fetchDisplayLogos = useCallback(async () => {
    try {
      const response = await fetch('/api/display-logos', { cache: 'no-store' })
      if (response.ok) setDisplayLogos(await response.json())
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
    if (state?.logosRevision === undefined) return
    const id = window.setTimeout(() => { void fetchDisplayLogos() }, 0)
    return () => window.clearTimeout(id)
  }, [state?.logosRevision, fetchDisplayLogos])

  useEffect(() => {
    const refresh = () => { void fetchState() }
    const channel = new BroadcastChannel('event-timer-sync')
    channel.onmessage = refresh
    window.addEventListener('storage', refresh)
    return () => {
      channel.close()
      window.removeEventListener('storage', refresh)
    }
  }, [fetchState])

  /* local 1-second tick — just -1 per tick; poll every 2s corrects drift */
  useEffect(() => {
    if (state?.timer.status !== 'running') return
    const tick = () => {
      if (stateRef.current?.timer.status !== 'running') return
      setRemaining(getAnchoredRemaining())
    }
    tick()
    const interval = window.setInterval(tick, 200)
    return () => window.clearInterval(interval)
  }, [state?.timer.status, state?.timer.startTime, getAnchoredRemaining])

  /* timer API helper */
  const timerAPI = useCallback((body: Record<string, unknown>) => {
    const version = ++timerRequestVersion.current
    pendingTimerRequests.current += 1
    const current = stateRef.current
    if (current) {
      const timer = getOptimisticTimer(current.timer, body)
      const optimisticRemaining = body.action === 'set'
        ? timer.duration
        : body.action === 'start' && current.timer.status === 'idle'
          ? timer.duration
          : getAnchoredRemaining()
      const optimisticState: StateResponse = {
        ...current,
        timer: { ...timer, remaining: optimisticRemaining },
      }
      stateRef.current = optimisticState
      setState(optimisticState)
      anchorRemaining(optimisticState.timer.remaining)
    }

    timerRequestQueue.current = timerRequestQueue.current
      .catch(() => undefined)
      .then(async () => {
        const response = await fetch('/api/timer', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
        if (!response.ok) throw new Error('Timer update failed')
        const timer = await response.json() as TimerData & { remaining: number }
        if (version !== timerRequestVersion.current || !stateRef.current) return
        const confirmedState = { ...stateRef.current, timer }
        stateRef.current = confirmedState
        setState(confirmedState)
        anchorRemaining(timer.remaining)
      })
      .catch(() => {
        if (version === timerRequestVersion.current) void fetchState()
      })
      .finally(() => {
        pendingTimerRequests.current = Math.max(0, pendingTimerRequests.current - 1)
        if (pendingTimerRequests.current === 0) void fetchState()
      })
  }, [anchorRemaining, fetchState, getAnchoredRemaining])

  /* derived */
  const s          = state
  const status     = s?.timer.status ?? 'idle'
  const isFinished = status === 'finished' || (status === 'running' && remaining === 0)
  const isRunning  = status === 'running' && remaining > 0
  const isPaused   = status === 'paused'
  const pct        = s && s.timer.duration > 0
    ? Math.max(0, Math.min(100, ((s.timer.duration - remaining) / s.timer.duration) * 100))
    : 0
  const timerColor = isFinished ? '#DC2626' : isPaused ? '#D97706' : status === 'running' ? '#1E3A8A' : '#94A3B8'
  const logos = displayLogos === null
    ? []
    : displayLogos.length
      ? displayLogos.map(logo => ({ src: logo.data, alt: logo.name, scale: 1.25 }))
      : DEFAULT_LOGOS.map(logo => ({ ...logo, scale: 1 }))

  /* ════════════════════════════════════════════════════
     RENDER
  ════════════════════════════════════════════════════ */
  return (
    <div
      className="min-h-screen w-full flex flex-col items-center select-none
                 py-4 sm:py-5 md:py-6 lg:py-7 xl:py-8
                 px-4 sm:px-5 md:px-6 lg:px-8"
      style={{ background: '#FFFFFF', fontFamily: 'var(--font-sans)' }}
    >

      {/* ══ LOGOS ════════════════════════════════════════ */}
      <div className="flex items-center justify-center
                      gap-4 sm:gap-6 md:gap-8 lg:gap-10
                      min-h-14 sm:min-h-16 md:min-h-[4.5rem] lg:min-h-20 xl:min-h-24
                      mb-3 sm:mb-4 md:mb-5 lg:mb-7 xl:mb-8">
        {logos.map((logo, i) => (
          <div key={i} className="flex items-center justify-center
                                  h-14 sm:h-16 md:h-[4.5rem] lg:h-20 xl:h-24">
            <Image
              src={logo.src} alt={logo.alt}
              width={280} height={112}
              className="relative z-10 object-contain w-auto
                         max-h-14 sm:max-h-16 md:max-h-[4.5rem] lg:max-h-20 xl:max-h-24"
              style={{ transform: `scale(${logo.scale})` }}
              unoptimized
            />
          </div>
        ))}
      </div>

      {/* ══ EVENT INFO — 4 lines, compact ════════════════ */}
      <div className="text-center w-full max-w-xs sm:max-w-2xl md:max-w-3xl lg:max-w-4xl xl:max-w-5xl
                      mb-3 sm:mb-4 lg:mb-4"
           style={{ lineHeight: 1.35 }}>
        <h1
          className="font-black mb-0.5 sm:mb-1"
          style={{ fontSize: 'clamp(0.95rem, 3vw, 1.75rem)', color: '#1E3A8A', lineHeight: 1.3 }}
        >
          {s?.event.name ?? 'หลักสูตรคณาจารย์นิเทศ CWIE สำหรับผู้ไม่เคยอบรม'}
        </h1>
        {s?.event.subtitle && (
          <p className="font-semibold mb-0.5"
             style={{ fontSize: 'clamp(0.8rem, 1.4vw, 1.1rem)', color: '#F37321', lineHeight: 1.3 }}>
            {s.event.subtitle}
          </p>
        )}
        {s?.event.date && (
          <p className="text-gray-600 mb-0.5"
             style={{ fontSize: 'clamp(0.75rem, 1vw, 1rem)', lineHeight: 1.3 }}>
            วันที่ {s.event.date}
          </p>
        )}
        {s?.event.venue && (
          <p className="text-gray-600"
             style={{ fontSize: 'clamp(0.75rem, 1vw, 1rem)', lineHeight: 1.3 }}>
            {s.event.venue}
          </p>
        )}
        {s?.event.organizer && (
          <p className="mt-1 text-gray-400"
             style={{ fontSize: 'clamp(0.68rem, 0.9vw, 0.85rem)', lineHeight: 1.3 }}>
            ผู้จัดงาน: {s.event.organizer}
          </p>
        )}
      </div>

      {/* ══ CURRENT TIME ═════════════════════════════════ */}
      <div className="text-center mb-3 sm:mb-4 md:mb-5 lg:mb-6 xl:mb-8">
        <p className="text-gray-400 font-medium mb-0.5
                      text-xs sm:text-sm md:text-base lg:text-lg">
          เวลาปัจจุบัน
        </p>
        <p
          className="font-black font-mono leading-none tracking-tight"
          style={{ fontSize: 'clamp(2rem, 8vw, 5.5rem)', color: '#1E3A8A' }}
        >
          {clock.timeStr}
        </p>
        <p className="font-medium mt-1"
           style={{ fontSize: 'clamp(0.7rem, 1.3vw, 1rem)', color: '#F37321' }}>
          {clock.dateStr}
        </p>
      </div>

      {/* ══ TIMER CARD ═══════════════════════════════════ */}
      <div
        className="w-full text-center
                   max-w-xs sm:max-w-md md:max-w-lg
                   rounded-2xl lg:rounded-3xl
                   px-4 sm:px-5 md:px-6
                   py-4 sm:py-4 md:py-5
                   mb-3 sm:mb-4"
        style={{ background: '#EFF6FF', border: '1px solid #BFDBFE' }}
      >
        {/* Session name or timer label */}
        {s?.currentSession ? (
          <div className="hidden mb-2 sm:mb-3">
            <p className="font-semibold uppercase tracking-widest text-blue-400
                          text-xs mb-0.5 sm:mb-1">
              หัวข้อปัจจุบัน
            </p>
            <p className="font-bold text-blue-900
                          text-sm sm:text-base lg:text-xl">
              {s.currentSession.name}
            </p>
            <p className="text-gray-400 text-xs sm:text-sm">
              {s.currentSession.startTime} – {s.currentSession.endTime} น.
            </p>
          </div>
        ) : s?.timer.label ? (
          <p className="font-semibold text-blue-600 mb-2 sm:mb-3
                        text-sm sm:text-base lg:text-lg">
            {s.timer.label}
          </p>
        ) : null}

        <p className="text-gray-400 font-medium mb-0.5
                      text-xs sm:text-sm md:text-base lg:text-lg">
          นาฬิกาจับเวลา
        </p>

        {/* Timer digits */}
        <div
          className={`font-black font-mono tabular-nums leading-none ${isFinished ? 'animate-pulse' : ''}`}
          style={{
            fontSize: 'clamp(4.125rem, 12vw, 7.5rem)',
            color: timerColor,
            letterSpacing: '-0.02em',
          }}
        >
          {fmt(remaining)}
        </div>

        {/* Status */}
        <p className="text-gray-400 font-medium mt-1.5 sm:mt-2
                      text-xs sm:text-sm lg:text-base">
          {STATUS_LABEL[status]}
          {isRunning && (
            <span className="ml-2 inline-block w-2 h-2 rounded-full bg-green-500 animate-pulse align-middle" />
          )}
        </p>

        {/* Progress bar */}
        {status !== 'idle' && (
          <div className="mt-2 sm:mt-3">
            <div className="h-1.5 sm:h-2 rounded-full overflow-hidden bg-blue-100">
              <div
                className="h-full rounded-full transition-all duration-1000"
                style={{
                  width: `${pct}%`,
                  background: isFinished ? '#DC2626' : isPaused ? '#F59E0B' : '#1E3A8A',
                }}
              />
            </div>
            <p className="text-right mt-0.5 text-blue-400 text-xs">
              {Math.round(pct)}%
            </p>
          </div>
        )}

        {/* ── CONTROLS ─────────────────────────────────── */}
      </div>

      <div
        className="w-full max-w-xs sm:max-w-md md:max-w-lg rounded-2xl lg:rounded-3xl px-4 sm:px-5 md:px-6 py-4 sm:py-4 md:py-5 mb-4 sm:mb-5 lg:mb-6"
        style={{ background: '#EFF6FF', border: '1px solid #BFDBFE' }}
      >
        <div className="space-y-2 sm:space-y-2.5">
          <p className="font-bold text-blue-800 text-xs sm:text-sm">ตั้งค่านับเวลาถอยหลัง</p>

          {/* Preset buttons */}
          <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
            {[5, 10, 15, 30].map(min => (
              <button
                key={min}
                onClick={() => timerAPI({ action: 'set', duration: min * 60 })}
                className="font-bold rounded-full py-2 text-white transition-opacity hover:opacity-80 active:opacity-60 text-xs sm:text-sm"
                style={{ background: '#2554D8' }}
              >
                {min} นาที
              </button>
            ))}
          </div>

          {/* Custom minutes input + set button */}
          <div className="flex gap-2">
            <input
              type="number"
              min={1}
              max={240}
              value={customMin}
              onChange={e => setCustomMin(Number(e.target.value))}
              aria-label="จำนวนนาที"
              className="flex-1 rounded-full border border-gray-200 bg-white text-center font-semibold text-gray-700 outline-none focus:border-blue-300
                         text-sm sm:text-base
                         py-1.5 sm:py-2 px-4"
            />
            <button
              onClick={() => timerAPI({ action: 'set', duration: customMin * 60 })}
              className="rounded-full px-4 sm:px-5 py-1.5 sm:py-2 text-white font-bold transition-opacity hover:opacity-80 active:opacity-60
                         text-sm sm:text-base flex-shrink-0"
              style={{ background: '#FF6B14' }}
            >
              ตั้งเวลา
            </button>
          </div>

          {/* Start / Pause / Resume  +  Reset */}
          <div className="flex gap-2 sm:gap-3">
            {status === 'running' ? (
              <button
                onClick={() => timerAPI({ action: 'pause' })}
                className="flex-1 rounded-full py-2 sm:py-2.5 text-white font-bold transition-opacity hover:opacity-80 active:opacity-60
                           text-sm sm:text-base lg:text-lg"
                style={{ background: '#D97706' }}
              >
                หยุด
              </button>
            ) : status === 'paused' ? (
              <button
                onClick={() => timerAPI({ action: 'resume' })}
                className="flex-1 rounded-full py-2 sm:py-2.5 text-white font-bold transition-opacity hover:opacity-80 active:opacity-60
                           text-sm sm:text-base lg:text-lg"
                style={{ background: '#15803D' }}
              >
                ต่อ
              </button>
            ) : (
              <button
                onClick={() => timerAPI({ action: 'start' })}
                className="flex-1 rounded-full py-2 sm:py-2.5 text-white font-bold transition-opacity hover:opacity-80 active:opacity-60
                           text-sm sm:text-base lg:text-lg"
                style={{ background: '#15803D' }}
              >
                เริ่ม
              </button>
            )}
            <button
              onClick={() => timerAPI({ action: 'reset' })}
              className="flex-1 rounded-full py-2 sm:py-2.5 text-white font-bold transition-opacity hover:opacity-80 active:opacity-60
                         text-sm sm:text-base lg:text-lg"
              style={{ background: '#687A94' }}
            >
              รีเซ็ต
            </button>
          </div>
        </div>
      </div>

      {s?.event.footerText && (
        <p className="mb-4 text-center text-gray-400"
           style={{ fontSize: 'clamp(0.65rem, 0.9vw, 0.8rem)' }}>
          {s.event.footerText}
        </p>
      )}

      {/* ══ SCHEDULE ═════════════════════════════════════ */}
      {s?.schedule && s.schedule.length > 0 && (
        <div className="hidden w-full max-w-xs sm:max-w-md md:max-w-xl lg:max-w-2xl">
          <h3 className="text-center font-semibold text-gray-400 uppercase tracking-widest
                         text-xs sm:text-xs lg:text-sm
                         mb-2 sm:mb-3">
            ตารางกิจกรรม
          </h3>
          <div className="space-y-1 sm:space-y-1.5 lg:space-y-2">
            {s.schedule.map(sess => (
              <div
                key={sess.id}
                className={`flex items-center gap-2 sm:gap-3 lg:gap-4
                            px-3 sm:px-4 lg:px-5
                            py-1.5 sm:py-2 lg:py-3
                            rounded-xl lg:rounded-2xl
                            ${sess.isActive
                              ? 'border-2 border-blue-300 bg-blue-50'
                              : 'border border-gray-100 bg-gray-50'}`}
              >
                <span className="font-mono font-semibold text-gray-400 flex-shrink-0
                                 text-xs sm:text-xs lg:text-sm
                                 w-9 sm:w-11 lg:w-14">
                  {sess.startTime}
                </span>
                <span className={`font-medium flex-1
                                  text-xs sm:text-sm lg:text-base
                                  ${sess.isActive ? 'text-blue-800' : 'text-gray-700'}`}>
                  {sess.name}
                </span>
                {sess.isActive && (
                  <span className="text-white font-bold rounded-full flex-shrink-0
                                   text-xs px-1.5 sm:px-2 py-0.5"
                        style={{ background: '#F37321' }}>
                    กำลังดำเนินการ
                  </span>
                )}
              </div>
            ))}
          </div>
          {s.nextSession && (
            <p className="text-center text-gray-400 mt-2 sm:mt-3
                          text-xs sm:text-sm">
              ถัดไป:{' '}
              <span className="font-semibold text-gray-600">{s.nextSession.name}</span>
              {' '}เวลา {s.nextSession.startTime} น.
            </p>
          )}
        </div>
      )}

      {/* ══ ANNOUNCEMENT ═════════════════════════════════ */}
      {s?.announcement?.active && (
        s.announcement.type === 'fullscreen' ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6"
               style={{ background: 'rgba(15,23,42,0.88)' }}>
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl p-8 sm:p-12 text-center">
              <div className="text-5xl sm:text-6xl mb-4 sm:mb-6">📢</div>
              <p className="font-bold text-gray-900 leading-relaxed"
                 style={{ fontSize: 'clamp(1.25rem, 3vw, 3rem)' }}>
                {s.announcement.message}
              </p>
            </div>
          </div>
        ) : (
          <div className="fixed bottom-0 left-0 right-0 z-40 shadow-lg"
               style={{ background: '#1E3A8A' }}>
            <div className="flex items-center gap-3 px-5 sm:px-8
                            py-2.5 sm:py-3 lg:py-3.5">
              <span className="text-lg sm:text-xl flex-shrink-0">📢</span>
              <p className="text-white font-semibold
                            text-sm sm:text-base lg:text-lg">
                {s.announcement.message}
              </p>
            </div>
          </div>
        )
      )}
    </div>
  )
}
