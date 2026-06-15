import type { TimerStatus } from '@/lib/types'

const CONFIG: Record<TimerStatus, { label: string; color: string; pulse: boolean }> = {
  running: { label: 'กำลังดำเนินการ', color: '#16A34A', pulse: true },
  paused:  { label: 'หยุดชั่วคราว',   color: '#F59E0B', pulse: false },
  finished: { label: 'หมดเวลา',        color: '#DC2626', pulse: true },
  idle:    { label: 'รอเริ่ม',         color: '#64748B', pulse: false },
}

export default function StatusBadge({ status }: { status: TimerStatus }) {
  const { label, color, pulse } = CONFIG[status]
  return (
    <div className="flex items-center justify-center gap-2.5">
      <span
        className={`w-3 h-3 rounded-full ${pulse ? 'animate-pulse' : ''}`}
        style={{ background: color }}
      />
      <span className="text-white/80 font-semibold text-xl tracking-wider">{label}</span>
    </div>
  )
}
