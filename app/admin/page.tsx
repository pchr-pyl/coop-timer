'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { QRCodeSVG } from 'qrcode.react'
import { Timer, Calendar, Image, Megaphone, Settings, LogOut, Monitor, Smartphone, QrCode, ExternalLink } from 'lucide-react'
import TimerTab from '@/components/admin/tabs/TimerTab'
import EventTab from '@/components/admin/tabs/EventTab'
import ScheduleTab from '@/components/admin/tabs/ScheduleTab'
import LogoTab from '@/components/admin/tabs/LogoTab'
import AnnouncementTab from '@/components/admin/tabs/AnnouncementTab'

const TABS = [
  { id: 'timer',        label: 'ไทม์เมอร์',       icon: Timer },
  { id: 'event',        label: 'ข้อมูลงาน',        icon: Calendar },
  { id: 'schedule',     label: 'ตารางกิจกรรม',    icon: Settings },
  { id: 'logos',        label: 'โลโก้',            icon: Image },
  { id: 'announcement', label: 'ประกาศ',           icon: Megaphone },
  { id: 'qr',          label: 'QR Code',           icon: QrCode },
]

export default function AdminPage() {
  const [tab, setTab] = useState('timer')
  const [origin, setOrigin] = useState('')
  const router = useRouter()

  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (sessionStorage.getItem('wu_admin') !== '1') {
        router.replace('/admin/login')
        return
      }
      setOrigin(window.location.origin)
    }
  }, [router])

  const logout = () => {
    sessionStorage.removeItem('wu_admin')
    router.push('/admin/login')
  }

  if (!origin) return null

  return (
    <div className="min-h-screen flex" style={{ background: '#F8FAFC', fontFamily: 'var(--font-sans)' }}>
      {/* Sidebar */}
      <aside className="w-56 min-h-screen flex flex-col bg-white border-r border-gray-100 shadow-sm flex-shrink-0">
        {/* Logo */}
        <div className="p-5 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #F37321, #7B5AA6)' }}>
              <Timer className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm font-bold text-gray-900 leading-none">Event Timer</p>
              <p className="text-xs text-gray-400 mt-0.5">Admin Panel</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 space-y-0.5">
          {TABS.map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                tab === t.id
                  ? 'text-white'
                  : 'text-gray-500 hover:bg-gray-50 hover:text-gray-700'
              }`}
              style={tab === t.id ? { background: 'linear-gradient(135deg, #F37321, #7B5AA6)' } : {}}>
              <t.icon className="w-4 h-4 flex-shrink-0" />
              {t.label}
            </button>
          ))}
        </nav>

        {/* Quick links */}
        <div className="p-3 border-t border-gray-100 space-y-1">
          <Link href="/" target="_blank"
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-gray-500 hover:bg-gray-50 hover:text-gray-700 transition-colors">
            <Monitor className="w-3.5 h-3.5" /> จอแสดงผล
            <ExternalLink className="w-3 h-3 ml-auto" />
          </Link>
          <Link href="/viewer" target="_blank"
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-gray-500 hover:bg-gray-50 hover:text-gray-700 transition-colors">
            <Smartphone className="w-3.5 h-3.5" /> ผู้เข้าร่วม
            <ExternalLink className="w-3 h-3 ml-auto" />
          </Link>
          <button onClick={logout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-gray-500 hover:bg-red-50 hover:text-red-600 transition-colors">
            <LogOut className="w-3.5 h-3.5" /> ออกจากระบบ
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        {/* Header bar */}
        <div className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-gray-900">
              {TABS.find(t => t.id === tab)?.label}
            </h1>
            <p className="text-xs text-gray-400 mt-0.5">Walailak University Event Timer System</p>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/" target="_blank">
              <button className="flex items-center gap-1.5 px-3 py-2 text-xs border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50">
                <Monitor className="w-3.5 h-3.5" /> จอแสดงผล
              </button>
            </Link>
            <Link href="/viewer" target="_blank">
              <button className="flex items-center gap-1.5 px-3 py-2 text-xs border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50">
                <Smartphone className="w-3.5 h-3.5" /> ผู้เข้าร่วม
              </button>
            </Link>
          </div>
        </div>

        {/* Tab content */}
        <div className="p-6">
          {tab === 'timer'        && <TimerTab />}
          {tab === 'event'        && <EventTab />}
          {tab === 'schedule'     && <ScheduleTab />}
          {tab === 'logos'        && <LogoTab />}
          {tab === 'announcement' && <AnnouncementTab />}
          {tab === 'qr'           && (
            <div className="max-w-2xl space-y-6">
              <div className="grid grid-cols-2 gap-5">
                {[
                  { label: 'จอแสดงผลหลัก (Projector)', url: origin, icon: Monitor, color: '#0A1628' },
                  { label: 'ผู้เข้าร่วม (Mobile)', url: `${origin}/viewer`, icon: Smartphone, color: '#7B5AA6' },
                ].map(item => (
                  <div key={item.label} className="bg-white rounded-2xl shadow-sm p-5 text-center">
                    <div className="flex items-center justify-center gap-2 mb-4">
                      <item.icon className="w-4 h-4" style={{ color: item.color }} />
                      <p className="text-sm font-semibold text-gray-900">{item.label}</p>
                    </div>
                    <div className="flex justify-center mb-4">
                      <div className="p-3 bg-white rounded-xl shadow-sm border border-gray-100">
                        <QRCodeSVG value={item.url} size={140} fgColor={item.color} level="M" />
                      </div>
                    </div>
                    <p className="text-xs text-gray-400 break-all bg-gray-50 rounded-lg p-2">{item.url}</p>
                    <Link href={item.url} target="_blank">
                      <button className="mt-3 w-full flex items-center justify-center gap-1.5 py-2 text-xs border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50">
                        <ExternalLink className="w-3 h-3" /> เปิดหน้าต่างใหม่
                      </button>
                    </Link>
                  </div>
                ))}
              </div>
              <div className="bg-blue-50 rounded-2xl p-4">
                <p className="text-sm font-medium text-blue-900 mb-1">วิธีใช้งาน</p>
                <ul className="text-xs text-blue-700 space-y-1 list-disc list-inside">
                  <li>แสกน QR <strong>จอแสดงผลหลัก</strong> บนโปรเจคเตอร์หรือจอ TV</li>
                  <li>แสกน QR <strong>ผู้เข้าร่วม</strong> สำหรับผู้เข้าร่วมสแกนด้วยมือถือ</li>
                  <li>ทุกหน้าอัปเดตอัตโนมัติทุก 2 วินาที</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
