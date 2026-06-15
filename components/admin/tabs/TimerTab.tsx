'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { Play, Pause, Square, RotateCcw, Plus, Minus } from 'lucide-react'
import type { TimerData } from '@/lib/types'

const QUICK = [
  { label: '5 นาที', s: 300 }, { label: '10 นาที', s: 600 }, { label: '15 นาที', s: 900 },
  { label: '20 นาที', s: 1200 }, { label: '30 นาที', s: 1800 }, { label: '45 นาที', s: 2700 },
  { label: '60 นาที', s: 3600 }, { label: '90 นาที', s: 5400 }, { label: '120 นาที', s: 7200 },
]

function getClientRemaining(timer: TimerData): number {
  if (timer.status === 'idle') return timer.duration
  if (timer.status === 'finished') return 0
  const start = new Date(timer.startTime!).getTime()
  if (timer.status === 'paused') {
    return Math.max(0, timer.duration - Math.floor((new Date(timer.pausedAt!).getTime() - start) / 1000))
  }
  return Math.max(0, timer.duration - Math.floor((Date.now() - start) / 1000))
}

function fmt(s: number) {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60
  return [h, m, ss].map(n => String(n).padStart(2, '0')).join(':')
}

export default function TimerTab() {
  const [timer, setTimer] = useState<TimerData & { remaining: number } | null>(null)
  const [remaining, setRemaining] = useState(0)
  const [cH, setCH] = useState('0')
  const [cM, setCM] = useState('25')
  const [cS, setCS] = useState('0')
  const [label, setLabel] = useState('')
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const timerDataRef = useRef<TimerData | null>(null)

  const fetchTimer = useCallback(async () => {
    const data = await fetch('/api/timer', { cache: 'no-store' }).then(r => r.json())
    setTimer(data)
    timerDataRef.current = data
    setRemaining(getClientRemaining(data))
  }, [])

  useEffect(() => {
    fetchTimer()
    const id = setInterval(fetchTimer, 2000)
    return () => clearInterval(id)
  }, [fetchTimer])

  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current)
    if (timer?.status === 'running') {
      timerRef.current = setInterval(() => {
        if (timerDataRef.current) setRemaining(getClientRemaining(timerDataRef.current))
      }, 1000)
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [timer?.status, timer?.startTime])

  const api = async (action: string, extra?: object) => {
    await fetch('/api/timer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...extra }),
    })
    fetchTimer()
  }

  const status = timer?.status ?? 'idle'
  const duration = timer?.duration ?? 1800
  const pct = duration > 0 ? Math.max(0, Math.min(100, ((duration - remaining) / duration) * 100)) : 0

  const STATUS_COLORS: Record<string, string> = {
    running: '#16A34A', paused: '#F59E0B', finished: '#DC2626', idle: '#64748B',
  }
  const STATUS_LABELS: Record<string, string> = {
    running: 'กำลังนับ', paused: 'หยุดชั่วคราว', finished: 'หมดเวลา', idle: 'พร้อมใช้งาน',
  }

  return (
    <div className="grid grid-cols-2 gap-6">
      {/* Live display */}
      <div className="space-y-4">
        <div className="bg-white rounded-2xl shadow-sm p-6 text-center">
          <div className="flex items-center justify-center gap-2 mb-4">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: STATUS_COLORS[status] }} />
            <span className="text-sm font-medium text-gray-500">{STATUS_LABELS[status]}</span>
          </div>

          {timer?.label && <p className="text-sm text-gray-400 mb-2">{timer.label}</p>}

          <div
            className="font-mono font-black tabular-nums leading-none"
            style={{
              fontSize: 'clamp(3rem, 8vw, 6rem)',
              color: status === 'finished' ? '#DC2626' : status === 'paused' ? '#F59E0B' : '#0A1628',
            }}
          >
            {fmt(remaining)}
          </div>

          {status !== 'idle' && (
            <div className="mt-4">
              <div className="h-2.5 rounded-full overflow-hidden bg-gray-100">
                <div className="h-full rounded-full transition-all duration-1000"
                  style={{ width: `${pct}%`, background: 'linear-gradient(to right, #F37321, #7B5AA6)' }} />
              </div>
              <p className="text-xs text-gray-400 mt-1">{Math.round(pct)}% เสร็จสิ้น</p>
            </div>
          )}

          {/* Controls */}
          <div className="flex items-center justify-center gap-2 mt-5">
            {status === 'idle' || status === 'finished' ? (
              <button onClick={() => api('start')}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white font-semibold text-sm"
                style={{ background: '#16A34A' }}>
                <Play className="w-4 h-4 fill-white" /> เริ่ม
              </button>
            ) : status === 'running' ? (
              <button onClick={() => api('pause')}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white font-semibold text-sm"
                style={{ background: '#F59E0B' }}>
                <Pause className="w-4 h-4" /> หยุด
              </button>
            ) : (
              <button onClick={() => api('resume')}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white font-semibold text-sm"
                style={{ background: '#16A34A' }}>
                <Play className="w-4 h-4 fill-white" /> ดำเนินต่อ
              </button>
            )}
            <button onClick={() => api('stop')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-white font-semibold text-sm bg-gray-200 text-gray-600 hover:bg-gray-300">
              <Square className="w-4 h-4" /> หยุด
            </button>
            <button onClick={() => api('reset')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 text-gray-600 font-medium text-sm hover:bg-gray-50">
              <RotateCcw className="w-4 h-4" /> รีเซ็ต
            </button>
          </div>

          {/* Time adjustment */}
          <div className="flex items-center justify-center gap-2 mt-3">
            {[{ label: '-5', s: -300 }, { label: '-1', s: -60 }, { label: '+1', s: 60 }, { label: '+5', s: 300 }].map(b => (
              <button key={b.s}
                onClick={() => api(b.s > 0 ? 'addTime' : 'reduceTime', { seconds: Math.abs(b.s) })}
                className="px-3 py-1.5 text-xs rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 font-mono">
                {b.label}m
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="space-y-4">
        {/* Quick start */}
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <p className="text-sm font-semibold text-gray-700 mb-3">เริ่มด่วน</p>
          <div className="grid grid-cols-3 gap-2">
            {QUICK.map(q => (
              <button key={q.s}
                onClick={() => api('start', { duration: q.s })}
                className="py-2 px-2 text-xs rounded-xl border border-gray-200 text-gray-600 hover:border-orange-300 hover:text-orange-600 hover:bg-orange-50 transition-colors font-medium">
                {q.label}
              </button>
            ))}
          </div>
        </div>

        {/* Custom timer */}
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <p className="text-sm font-semibold text-gray-700 mb-3">กำหนดเอง</p>
          <div className="space-y-3">
            <input
              type="text"
              value={label}
              onChange={e => setLabel(e.target.value)}
              placeholder="ป้ายกำกับ (ไม่บังคับ)"
              className="w-full px-3 py-2 text-sm border border-gray-200 rounded-xl outline-none focus:border-orange-400"
            />
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'ชั่วโมง', val: cH, set: setCH, max: 23 },
                { label: 'นาที', val: cM, set: setCM, max: 59 },
                { label: 'วินาที', val: cS, set: setCS, max: 59 },
              ].map(f => (
                <div key={f.label}>
                  <p className="text-xs text-gray-400 mb-1 text-center">{f.label}</p>
                  <input
                    type="number" min={0} max={f.max} value={f.val}
                    onChange={e => f.set(e.target.value)}
                    className="w-full text-center px-2 py-2.5 border border-gray-200 rounded-xl outline-none focus:border-orange-400 font-mono text-lg font-bold"
                  />
                </div>
              ))}
            </div>
            <button
              onClick={() => {
                const total = parseInt(cH || '0') * 3600 + parseInt(cM || '0') * 60 + parseInt(cS || '0')
                if (total > 0) api('start', { duration: total, label })
              }}
              className="w-full py-2.5 rounded-xl text-white font-semibold text-sm"
              style={{ background: 'linear-gradient(135deg, #F37321, #7B5AA6)' }}>
              <Play className="w-4 h-4 inline mr-2 fill-white" />
              เริ่มนับ
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
