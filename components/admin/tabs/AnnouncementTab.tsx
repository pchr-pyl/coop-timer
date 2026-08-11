'use client'

import { useState, useEffect } from 'react'
import { Send, X, MessageSquare, AlertCircle } from 'lucide-react'
import type { AnnouncementData } from '@/lib/types'

const QUICK = [
  'กรุณากลับเข้าห้องประชุม จะเริ่มกิจกรรมในอีก 5 นาที',
  'ขอเชิญรับประทานอาหารกลางวัน',
  'Coffee Break เวลา 15 นาที',
  'กรุณาปิดโทรศัพท์หรือตั้งเป็นโหมดเงียบ',
  'เตรียมพร้อมสำหรับกิจกรรมถัดไป',
  'ขอขอบคุณทุกท่านที่เข้าร่วมกิจกรรม',
]

export default function AnnouncementTab() {
  const [active, setActive] = useState<AnnouncementData | null>(null)
  const [message, setMessage] = useState('')
  const [type, setType] = useState<'banner' | 'fullscreen'>('banner')

  const fetchAnnouncement = async () => {
    const data = await fetch('/api/announcement').then(r => r.json())
    setActive(data)
  }

  useEffect(() => {
    const id = window.setTimeout(fetchAnnouncement, 0)
    return () => window.clearTimeout(id)
  }, [])

  const send = async (msg: string, t?: 'banner' | 'fullscreen') => {
    if (!msg.trim()) return
    await fetch('/api/announcement', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: msg.trim(), type: t ?? type }),
    })
    setMessage('')
    fetchAnnouncement()
  }

  const clear = async () => {
    await fetch('/api/announcement', { method: 'DELETE' })
    fetchAnnouncement()
  }

  return (
    <div className="grid grid-cols-2 gap-6 max-w-3xl">
      {/* Compose */}
      <div className="space-y-4">
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">ส่งประกาศ</h3>

          {active && (
            <div className="flex items-start gap-3 p-3 rounded-xl mb-4"
              style={{ background: '#FFF7ED', border: '1px solid #FED7AA' }}>
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: '#F37321' }} />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-orange-700 mb-0.5">กำลังแสดง:</p>
                <p className="text-sm text-orange-800 truncate">{active.message}</p>
              </div>
              <button onClick={clear} className="text-orange-400 hover:text-orange-600 flex-shrink-0">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <textarea
            value={message}
            onChange={e => setMessage(e.target.value)}
            placeholder="พิมพ์ข้อความประกาศ..."
            rows={4}
            className="w-full px-3 py-2.5 border border-gray-200 rounded-xl outline-none focus:border-orange-400 text-sm resize-none"
          />

          <div className="flex items-center gap-2 mt-3 mb-4">
            {(['banner', 'fullscreen'] as const).map(t => (
              <button key={t}
                onClick={() => setType(t)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  type === t ? 'border-orange-400 text-orange-600 bg-orange-50' : 'border-gray-200 text-gray-500 hover:border-gray-300'
                }`}>
                {t === 'banner' ? <MessageSquare className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
                {t === 'banner' ? 'แถบล่าง' : 'เต็มจอ'}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => send(message)}
              disabled={!message.trim()}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-white font-semibold text-sm flex-1 disabled:opacity-50"
              style={{ background: '#123B5D' }}>
              <Send className="w-4 h-4" /> ส่งประกาศ
            </button>
            {active && (
              <button onClick={clear}
                className="px-4 py-2.5 rounded-xl border border-red-200 text-red-500 text-sm font-medium hover:bg-red-50">
                ปิดประกาศ
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Quick messages */}
      <div className="space-y-4">
        <div className="bg-white rounded-2xl shadow-sm p-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">ข้อความด่วน</h3>
          <div className="space-y-2">
            {QUICK.map((q, i) => (
              <button key={i}
                onClick={() => send(q)}
                className="w-full text-left text-sm p-3 rounded-xl border border-gray-200 text-gray-700 hover:border-orange-300 hover:bg-orange-50 transition-colors leading-snug">
                {q}
              </button>
            ))}
          </div>
          <div className="mt-3 pt-3 border-t border-gray-100">
            <p className="text-xs text-gray-400 mb-2">ส่งแบบเต็มจอ:</p>
            <div className="space-y-2">
              {QUICK.slice(0, 2).map((q, i) => (
                <button key={i}
                  onClick={() => send(q, 'fullscreen')}
                  className="w-full text-left text-xs p-2.5 rounded-xl border border-gray-200 text-gray-600 hover:border-purple-300 hover:bg-purple-50 transition-colors">
                  <span className="text-purple-500 font-bold mr-1">⛶</span>{q}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
