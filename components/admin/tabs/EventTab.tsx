'use client'

import { useState, useEffect } from 'react'
import { Save, Loader2 } from 'lucide-react'
import type { EventData } from '@/lib/types'

const FIELDS: { key: keyof EventData; label: string; placeholder: string; multiline?: boolean }[] = [
  { key: 'name',       label: 'ชื่องาน *',        placeholder: 'หลักสูตรคณาจารย์นิเทศ CWIE สำหรับผู้ไม่เคยอบรม' },
  { key: 'subtitle',   label: 'ชื่อรอง',            placeholder: '(ฉบับปรับปรุง พ.ศ. 2566)' },
  { key: 'date',       label: 'วันที่จัดงาน',       placeholder: '25–26 สิงหาคม 2568' },
  { key: 'venue',      label: 'สถานที่',            placeholder: 'โรงแรมแกรนด์ฟอร์จูน นครศรีธรรมราช' },
  { key: 'organizer',  label: 'ผู้จัดงาน',          placeholder: 'มหาวิทยาลัยวลัยลักษณ์' },
  { key: 'footerText', label: 'ข้อความท้ายจอ',     placeholder: '© มหาวิทยาลัยวลัยลักษณ์' },
]

export default function EventTab() {
  const [form, setForm] = useState<EventData>({
    name: '', subtitle: '', date: '', venue: '', organizer: '', footerText: '',
  })
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    fetch('/api/event').then(r => r.json()).then(setForm)
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    await fetch('/api/event', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <form onSubmit={handleSave}>
      <div className="bg-white rounded-2xl shadow-sm p-6 max-w-2xl">
        <h3 className="text-base font-semibold text-gray-900 mb-5">ข้อมูลงาน</h3>
        <div className="space-y-4">
          {FIELDS.map(f => (
            <div key={f.key}>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">{f.label}</label>
              <input
                type="text"
                value={form[f.key]}
                onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                placeholder={f.placeholder}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl outline-none focus:border-orange-400 text-sm"
              />
            </div>
          ))}
        </div>
        <div className="mt-6">
          <button type="submit"
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-white font-semibold text-sm"
            style={{ background: 'linear-gradient(135deg, #F37321, #7B5AA6)' }}
            disabled={saving}>
            {saving
              ? <Loader2 className="w-4 h-4 animate-spin" />
              : <Save className="w-4 h-4" />}
            {saved ? '✓ บันทึกแล้ว' : 'บันทึก'}
          </button>
        </div>
      </div>
    </form>
  )
}
