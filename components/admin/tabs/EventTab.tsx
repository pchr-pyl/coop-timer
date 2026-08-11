'use client'

import { useState, useEffect } from 'react'
import { Save, Loader2, Archive, RotateCcw, Trash2 } from 'lucide-react'
import type { EventArchive, EventData } from '@/lib/types'

const FIELDS: { key: keyof EventData; label: string; placeholder: string }[] = [
  { key: 'name', label: 'ชื่องาน *', placeholder: 'หลักสูตรคณาจารย์นิเทศ CWIE สำหรับผู้ไม่เคยอบรม' },
  { key: 'subtitle', label: 'ชื่อรอง', placeholder: '(ฉบับปรับปรุง พ.ศ. 2566)' },
  { key: 'date', label: 'วันที่จัดงาน', placeholder: '25–26 สิงหาคม 2568' },
  { key: 'venue', label: 'สถานที่', placeholder: 'โรงแรมแกรนด์ฟอร์จูน นครศรีธรรมราช' },
  { key: 'organizer', label: 'ผู้จัดงาน', placeholder: 'มหาวิทยาลัยวลัยลักษณ์' },
  { key: 'footerText', label: 'ข้อความท้ายจอ', placeholder: '© มหาวิทยาลัยวลัยลักษณ์' },
]

const EMPTY_EVENT: EventData = { name: '', subtitle: '', date: '', venue: '', organizer: '', footerText: '' }

export default function EventTab() {
  const [form, setForm] = useState<EventData>(EMPTY_EVENT)
  const [archives, setArchives] = useState<EventArchive[]>([])
  const [saving, setSaving] = useState(false)
  const [archiving, setArchiving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [archiveDialogOpen, setArchiveDialogOpen] = useState(false)
  const [archiveName, setArchiveName] = useState('')

  const notifyDisplay = () => {
    localStorage.setItem('event-timer-refresh', 'event-updated')
    const channel = new BroadcastChannel('event-timer-sync')
    channel.postMessage('event-updated')
    channel.close()
  }

  const fetchArchives = async () => {
    const response = await fetch('/api/event-archives')
    if (response.ok) setArchives(await response.json())
  }

  useEffect(() => {
    const id = window.setTimeout(() => {
      void fetch('/api/event').then(r => r.json()).then(setForm)
      void fetchArchives()
    }, 0)
    return () => window.clearTimeout(id)
  }, [])

  const saveCurrent = async () => {
    const response = await fetch('/api/event', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    if (!response.ok) return false
    notifyDisplay()
    setSaved(true)
    window.setTimeout(() => setSaved(false), 2000)
    return true
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    await saveCurrent()
    setSaving(false)
  }

  const saveToArchive = async () => {
    const name = archiveName.trim() || form.name || 'ชุดข้อมูลงาน'
    setArchiving(true)
    const response = await fetch('/api/event-archives', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name.trim() || form.name, event: form }),
    })
    if (response.ok) {
      notifyDisplay()
      await fetchArchives()
      setArchiveDialogOpen(false)
      setArchiveName('')
    }
    setArchiving(false)
  }

  const applyArchive = async (archive: EventArchive) => {
    setSaving(true)
    setForm(archive.event)
    const response = await fetch('/api/event', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(archive.event),
    })
    if (response.ok) notifyDisplay()
    setSaving(false)
  }

  const deleteArchive = async (archive: EventArchive) => {
    if (!window.confirm(`ลบชุดข้อมูล “${archive.name}” ออกจากคลังใช่หรือไม่?`)) return
    await fetch(`/api/event-archives?id=${archive.id}`, { method: 'DELETE' })
    await fetchArchives()
  }

  return (
    <div className="space-y-5 max-w-2xl">
      <form onSubmit={handleSave} className="bg-white rounded-2xl shadow-sm p-6">
        <h3 className="text-base font-semibold text-gray-900 mb-5">ข้อมูลงาน</h3>
        <div className="space-y-4">
          {FIELDS.map(f => (
            <div key={f.key}>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">{f.label}</label>
              <input type="text" value={form[f.key]} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                placeholder={f.placeholder} className="w-full px-3 py-2.5 border border-gray-200 rounded-xl outline-none focus:border-orange-400 text-sm" />
            </div>
          ))}
        </div>
        <div className="mt-6 flex gap-2">
            <button type="submit" disabled={saving} className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white font-semibold text-sm" style={{ background: '#123B5D' }}>
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {saved ? 'บันทึกแล้ว' : 'บันทึก'}
            </button>
            <button type="button" onClick={() => { setArchiveName(form.name); setArchiveDialogOpen(true) }} disabled={archiving} className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold text-sm transition-colors">
              {archiving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Archive className="w-4 h-4" />}
              บันทึกเข้าคลัง
            </button>
        </div>
        <p className="mt-3 text-xs text-gray-400">ปุ่มบันทึกจะอัปเดตข้อมูลหน้าจอเท่านั้น ส่วนบันทึกเข้าคลังจะเก็บชุดข้อมูลไว้ใช้ซ้ำด้วย</p>
      </form>

      <section className="border-t border-gray-200 pt-5">
        <h3 className="text-sm font-semibold text-gray-700">คลังข้อมูลงาน ({archives.length})</h3>
        <p className="mt-1 text-xs text-gray-400">เลือกใช้ชุดเดิมได้ทันที หรือเก็บไว้เป็นต้นแบบสำหรับงานครั้งถัดไป</p>
        {archives.length === 0 ? (
          <p className="py-5 text-center text-sm text-gray-400">ยังไม่มีชุดข้อมูลในคลัง</p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {archives.slice().reverse().map(archive => (
              <article key={archive.id} className="rounded-xl border border-gray-100 bg-white p-4">
                <p className="truncate text-sm font-semibold text-gray-800">{archive.name}</p>
                <p className="mt-1 truncate text-xs text-gray-400">{archive.event.name || 'ไม่มีชื่องาน'}</p>
                <div className="mt-3 flex items-center gap-2">
                  <button type="button" onClick={() => applyArchive(archive)} className="inline-flex items-center gap-1.5 text-xs font-medium text-[#123B5D] hover:underline">
                    <RotateCcw className="h-3.5 w-3.5" /> ใช้ชุดนี้
                  </button>
                  <button type="button" onClick={() => deleteArchive(archive)} aria-label={`ลบ ${archive.name}`} className="ml-auto rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {archiveDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 p-4" role="presentation" onMouseDown={() => setArchiveDialogOpen(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="archive-dialog-title" className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl" onMouseDown={event => event.stopPropagation()}>
            <h3 id="archive-dialog-title" className="text-base font-semibold text-gray-900">ตั้งชื่อชุดข้อมูลในคลัง</h3>
            <p className="mt-1 text-sm text-gray-500">ตั้งชื่อให้ค้นหาและเรียกกลับมาใช้ครั้งถัดไปได้ง่าย</p>
            <label className="mt-4 block text-sm font-medium text-gray-700" htmlFor="archive-name">ชื่อชุดข้อมูล</label>
            <input id="archive-name" autoFocus value={archiveName} onChange={event => setArchiveName(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') void saveToArchive() }}
              className="mt-1.5 w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-orange-400" />
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setArchiveDialogOpen(false)} disabled={archiving} className="rounded-xl px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-100">ยกเลิก</button>
              <button type="button" onClick={saveToArchive} disabled={archiving} className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-600">
                {archiving && <Loader2 className="h-4 w-4 animate-spin" />} บันทึกเข้าคลัง
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
