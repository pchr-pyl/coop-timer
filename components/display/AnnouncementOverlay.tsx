import type { AnnouncementData } from '@/lib/types'

export default function AnnouncementOverlay({ announcement }: { announcement: AnnouncementData | null }) {
  if (!announcement || !announcement.active) return null

  if (announcement.type === 'fullscreen') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center animate-in fade-in duration-300"
        style={{ background: 'rgba(0,0,0,0.92)' }}>
        <div className="text-center px-12">
          <div className="text-8xl mb-8">📢</div>
          <p className="text-white font-bold leading-relaxed"
            style={{ fontSize: 'clamp(2rem, 4vw, 5rem)' }}>
            {announcement.message}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 animate-in slide-in-from-bottom duration-300"
      style={{ background: 'linear-gradient(135deg, #F37321, #d4600e)' }}>
      <div className="flex items-center gap-4 px-8 py-4">
        <span className="text-2xl">📢</span>
        <p className="text-white font-semibold text-xl">{announcement.message}</p>
      </div>
    </div>
  )
}
