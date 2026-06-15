'use client'

import { useState, useEffect, useRef } from 'react'
import { Plus, Trash2, GripVertical, Play, Save } from 'lucide-react'
import type { Session } from '@/lib/types'

const newSession = (order: number): Session => ({
  id: `s_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
  name: '',
  startTime: '09:00',
  endTime: '10:00',
  description: '',
  isActive: false,
})

export default function ScheduleTab() {
  const [sessions, setSessions] = useState<Session[]>([])
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [draft, setDraft] = useState<Session>(newSession(0))
  const dragIdx = useRef<number | null>(null)

  useEffect(() => {
    fetch('/api/schedule').then(r => r.json()).then(setSessions)
  }, [])

  const save = async (list: Session[]) => {
    setSaving(true)
    await fetch('/api/schedule', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(list),
    })
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 1500)
  }

  const addSession = () => {
    if (!draft.name.trim()) return
    const updated = [...sessions, draft]
    setSessions(updated)
    save(updated)
    setDraft(newSession(updated.length))
    setAddOpen(false)
  }

  const deleteSession = (id: string) => {
    const updated = sessions.filter(s => s.id !== id)
    setSessions(updated)
    save(updated)
  }

  const setActive = (id: string) => {
    const updated = sessions.map(s => ({ ...s, isActive: s.id === id ? !s.isActive : false }))
    setSessions(updated)
    save(updated)
  }

  // Drag & drop
  const onDragStart = (idx: number) => { dragIdx.current = idx }
  const onDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault()
    if (dragIdx.current === null || dragIdx.current === idx) return
    const arr = [...sessions]
    const [moved] = arr.splice(dragIdx.current, 1)
    arr.splice(idx, 0, moved)
    dragIdx.current = idx
    setSessions(arr)
  }
  const onDrop = () => { save(sessions); dragIdx.current = null }

  return (
    <div className="space-y-4 max-w-3xl">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold text-gray-900">ตารางกิจกรรม ({sessions.length} รายการ)</h3>
        <div className="flex gap-2">
          {sessions.length > 0 && (
            <button onClick={() => save(sessions)}
              className="flex items-center gap-1.5 px-3 py-2 text-sm border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50">
              <Save className="w-3.5 h-3.5" /> {saving ? 'กำลังบันทึก...' : saved ? '✓ บันทึกแล้ว' : 'บันทึก'}
            </button>
          )}
          <button onClick={() => { setDraft(newSession(sessions.length)); setAddOpen(true) }}
            className="flex items-center gap-1.5 px-3 py-2 text-sm rounded-xl text-white font-medium"
            style={{ background: 'linear-gradient(135deg, #F37321, #7B5AA6)' }}>
            <Plus className="w-4 h-4" /> เพิ่มกิจกรรม
          </button>
        </div>
      </div>

      {/* Session list */}
      {sessions.length === 0 ? (
        <div className="bg-white rounded-2xl shadow-sm p-12 text-center text-gray-400">
          <p className="text-4xl mb-3">📋</p>
          <p>ยังไม่มีกิจกรรม เพิ่มกิจกรรมแรกของคุณ</p>
        </div>
      ) : (
        <div className="space-y-2">
          {sessions.map((s, idx) => (
            <div key={s.id}
              draggable
              onDragStart={() => onDragStart(idx)}
              onDragOver={e => onDragOver(e, idx)}
              onDrop={onDrop}
              className={`bg-white rounded-xl shadow-sm flex items-center gap-3 px-4 py-3 cursor-grab transition-shadow hover:shadow-md ${s.isActive ? 'ring-2 ring-orange-400' : ''}`}>
              <div style={s.isActive ? { color: '#F37321' } : { color: '#CBD5E1' }}>
                <GripVertical className="w-4 h-4" />
              </div>

              <div className="w-24 flex-shrink-0 font-mono text-sm text-gray-500">
                <div>{s.startTime}</div>
                <div className="text-xs text-gray-400">{s.endTime}</div>
              </div>

              <div className="flex-1 min-w-0">
                <p className={`font-medium text-sm truncate ${s.isActive ? 'text-orange-600' : 'text-gray-900'}`}>
                  {s.name}
                  {s.isActive && <span className="ml-2 text-xs font-bold text-green-600">● ปัจจุบัน</span>}
                </p>
                {s.description && <p className="text-xs text-gray-400 truncate">{s.description}</p>}
              </div>

              <div className="flex items-center gap-1 flex-shrink-0">
                <button onClick={() => setActive(s.id)}
                  className={`p-1.5 rounded-lg transition-colors ${s.isActive ? 'text-green-600 bg-green-50' : 'text-gray-300 hover:text-green-500 hover:bg-green-50'}`}
                  title="ตั้งเป็นกิจกรรมปัจจุบัน">
                  <Play className="w-4 h-4" />
                </button>
                <button onClick={() => deleteSession(s.id)}
                  className="p-1.5 rounded-lg text-gray-300 hover:text-red-500 hover:bg-red-50 transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md">
            <h4 className="text-base font-semibold text-gray-900 mb-4">เพิ่มกิจกรรมใหม่</h4>
            <div className="space-y-3">
              <div>
                <label className="block text-sm text-gray-600 mb-1">ชื่อกิจกรรม *</label>
                <input type="text" value={draft.name}
                  onChange={e => setDraft(p => ({ ...p, name: e.target.value }))}
                  placeholder="เช่น การนิเทศนักศึกษาสหกิจ"
                  autoFocus
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl outline-none focus:border-orange-400 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm text-gray-600 mb-1">เวลาเริ่ม</label>
                  <input type="time" value={draft.startTime}
                    onChange={e => setDraft(p => ({ ...p, startTime: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl outline-none focus:border-orange-400 text-sm" />
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">เวลาสิ้นสุด</label>
                  <input type="time" value={draft.endTime}
                    onChange={e => setDraft(p => ({ ...p, endTime: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-200 rounded-xl outline-none focus:border-orange-400 text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">รายละเอียด</label>
                <input type="text" value={draft.description}
                  onChange={e => setDraft(p => ({ ...p, description: e.target.value }))}
                  placeholder="ไม่บังคับ"
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl outline-none focus:border-orange-400 text-sm" />
              </div>
              <div className="flex gap-3 pt-1">
                <button onClick={addSession}
                  disabled={!draft.name.trim()}
                  className="flex-1 py-2.5 rounded-xl text-white font-semibold text-sm disabled:opacity-50"
                  style={{ background: 'linear-gradient(135deg, #F37321, #7B5AA6)' }}>
                  เพิ่ม
                </button>
                <button onClick={() => setAddOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 font-medium text-sm">
                  ยกเลิก
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
