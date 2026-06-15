'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Lock, Eye, EyeOff } from 'lucide-react'

export default function LoginPage() {
  const [pwd, setPwd] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState(false)
  const [shake, setShake] = useState(false)
  const router = useRouter()

  useEffect(() => {
    if (sessionStorage.getItem('wu_admin') === '1') router.replace('/admin')
  }, [router])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (pwd === 'coop') {
      sessionStorage.setItem('wu_admin', '1')
      router.push('/admin')
    } else {
      setError(true)
      setShake(true)
      setTimeout(() => setShake(false), 500)
      setPwd('')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4"
      style={{ background: 'linear-gradient(135deg, #0A1628 0%, #1a0533 100%)' }}>
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex w-16 h-16 rounded-2xl items-center justify-center mb-4 shadow-lg"
            style={{ background: 'linear-gradient(135deg, #F37321, #7B5AA6)' }}>
            <Lock className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">Event Timer Admin</h1>
          <p className="text-white/50 text-sm mt-1">มหาวิทยาลัยวลัยลักษณ์</p>
        </div>

        <form onSubmit={handleSubmit}
          className={`bg-white/5 backdrop-blur border border-white/10 rounded-2xl p-6 ${shake ? 'animate-[shake_0.4s_ease-in-out]' : ''}`}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-white/70 mb-1.5">รหัสผ่าน</label>
              <div className="relative">
                <input
                  type={show ? 'text' : 'password'}
                  value={pwd}
                  onChange={e => { setPwd(e.target.value); setError(false) }}
                  placeholder="••••••••"
                  autoFocus
                  className={`w-full px-4 py-3 pr-12 rounded-xl text-white bg-white/10 border outline-none transition-colors ${
                    error ? 'border-red-500 bg-red-500/10' : 'border-white/20 focus:border-orange-400/60'
                  }`}
                />
                <button type="button" onClick={() => setShow(!show)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70">
                  {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {error && <p className="text-red-400 text-xs mt-1.5">รหัสผ่านไม่ถูกต้อง</p>}
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-xl text-white font-semibold transition-opacity hover:opacity-90"
              style={{ background: 'linear-gradient(135deg, #F37321, #7B5AA6)' }}>
              เข้าสู่ระบบ
            </button>
          </div>
        </form>
      </div>

      <style jsx global>{`
        @keyframes shake {
          0%,100%{transform:translateX(0)}
          20%{transform:translateX(-8px)}
          40%{transform:translateX(8px)}
          60%{transform:translateX(-5px)}
          80%{transform:translateX(5px)}
        }
      `}</style>
    </div>
  )
}
