'use client'

import { useState, useEffect, useRef } from 'react'
import Image from 'next/image'
import { Upload, Archive, RotateCcw, GripVertical, Loader2, Trash2 } from 'lucide-react'
import type { Logo } from '@/lib/types'

const MAX_LOGO_DATA_LENGTH = 900_000

async function readLogoFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('กรุณาเลือกไฟล์ภาพ PNG, JPG, WEBP หรือ SVG')

  if (file.type === 'image/svg+xml') {
    if (file.size > 500_000) throw new Error('ไฟล์ SVG มีขนาดใหญ่เกินไป กรุณาใช้ไฟล์ไม่เกิน 500 KB')
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์ SVG ได้'))
      reader.readAsDataURL(file)
    })
  }

  const source = URL.createObjectURL(file)
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new window.Image()
      element.onload = () => resolve(element)
      element.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์ภาพได้'))
      element.src = source
    })
    const scale = Math.min(1, 1000 / image.naturalWidth, 250 / image.naturalHeight)
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('เบราว์เซอร์ไม่รองรับการเตรียมไฟล์ภาพ')
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    const data = canvas.toDataURL('image/webp', 0.9)
    if (data.length > MAX_LOGO_DATA_LENGTH) throw new Error('ไฟล์ยังมีขนาดใหญ่เกินไป กรุณาลดรายละเอียดภาพหรือใช้ SVG')
    return data
  } finally {
    URL.revokeObjectURL(source)
  }
}

export default function LogoTab() {
  const [logos, setLogos] = useState<Logo[]>([])
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const dragIdx = useRef<number | null>(null)
  const activeLogos = logos.filter(logo => !logo.isArchived)
  const archivedLogos = logos.filter(logo => logo.isArchived)
  const notifyDisplay = () => {
    const channel = new BroadcastChannel('event-timer-sync')
    channel.postMessage('logos-updated')
    channel.close()
  }

  const fetchLogos = async () => {
    const data = await fetch('/api/logos').then(r => r.json())
    setLogos(data)
  }

  useEffect(() => {
    const id = window.setTimeout(fetchLogos, 0)
    return () => window.clearTimeout(id)
  }, [])

  const handleUpload = async (files: FileList | null) => {
    if (!files || uploading) return
    setUploadError('')
    setUploading(true)
    try {
      for (const file of Array.from(files)) {
        const data = await readLogoFile(file)
        const response = await fetch('/api/logos', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data, name: file.name.replace(/\.[^.]+$/, '') }),
        })
        if (!response.ok) {
          const result = await response.json().catch(() => null)
          throw new Error(result?.error || 'บันทึกโลโก้ไม่สำเร็จ กรุณาลองใหม่')
        }
        const savedLogo = await response.json() as Logo
        setLogos(current => [...current, savedLogo])
      }
      notifyDisplay()
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'อัปโหลดโลโก้ไม่สำเร็จ กรุณาลองใหม่')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const setArchived = async (id: string, isArchived: boolean) => {
    const response = await fetch(`/api/logos/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isArchived }),
    })
    if (!response.ok) return
    setLogos(current => current.map(logo => logo.id === id ? { ...logo, isArchived } : logo))
    notifyDisplay()
  }

  const deletePermanently = async (logo: Logo) => {
    if (!window.confirm(`ลบโลโก้ “${logo.name}” ถาวรใช่หรือไม่? การดำเนินการนี้ไม่สามารถกู้คืนได้`)) return
    const response = await fetch(`/api/logos/${logo.id}?permanent=true`, { method: 'DELETE' })
    if (!response.ok) return
    setLogos(current => current.filter(item => item.id !== logo.id))
    notifyDisplay()
  }

  const reorder = async (newOrder: Logo[]) => {
    const updated = [...newOrder.map((logo, order) => ({ ...logo, order })), ...archivedLogos]
    setLogos(updated)
    await fetch('/api/logos', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated),
    })
    notifyDisplay()
  }

  const onDragStart = (idx: number) => { dragIdx.current = idx }
  const onDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault()
    if (dragIdx.current === null || dragIdx.current === idx) return
    const arr = [...activeLogos]
    const [m] = arr.splice(dragIdx.current, 1)
    arr.splice(idx, 0, m)
    dragIdx.current = idx
    setLogos([...arr, ...archivedLogos])
  }
  const onDrop = () => { reorder(logos); dragIdx.current = null }

  return (
    <div className="space-y-4 max-w-2xl">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-gray-900">โลโก้ที่แสดง ({activeLogos.length})</h3>
          <p className="text-xs text-gray-500 mt-1">ขนาดแนะนำ 1000 × 250 พิกเซล · SVG คมชัดที่สุด</p>
        </div>
        <div>
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" multiple className="hidden" onChange={e => handleUpload(e.target.files)} />
          <button onClick={() => fileRef.current?.click()} disabled={uploading}
            className="flex items-center gap-2 px-4 py-2 text-sm rounded-xl text-white font-medium"
            style={{ background: '#123B5D' }}>
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            {uploading ? 'กำลังอัปโหลด...' : 'อัปโหลด'}
          </button>
        </div>
      </div>

      {/* Drop zone */}
      <div
        className="border-2 border-dashed border-gray-200 rounded-2xl p-8 text-center cursor-pointer hover:border-orange-300 transition-colors"
        onClick={() => fileRef.current?.click()}
        onDragOver={e => e.preventDefault()}
        onDrop={e => { e.preventDefault(); handleUpload(e.dataTransfer.files) }}>
        <div className="text-4xl mb-2">🖼️</div>
        <p className="text-sm text-gray-500">ลากไฟล์มาวางที่นี่ หรือคลิกเพื่อเลือก</p>
        <p className="text-xs text-gray-400 mt-1">ขนาดแนะนำ 1000 × 250 พิกเซล · รองรับ PNG, SVG, JPG · SVG คมชัดที่สุด · แนะนำพื้นหลังโปร่งใส</p>
      </div>
      {uploadError && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{uploadError}</p>
      )}

      {activeLogos.length === 0 ? (
        <p className="text-center text-gray-400 text-sm py-4">ยังไม่มีโลโก้</p>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {activeLogos.map((logo, idx) => (
            <div key={logo.id}
              draggable
              onDragStart={() => onDragStart(idx)}
              onDragOver={e => onDragOver(e, idx)}
              onDrop={onDrop}
              className="bg-white rounded-xl shadow-sm flex items-center gap-3 p-3 cursor-grab group hover:shadow-md transition-shadow">
              <GripVertical className="w-4 h-4 text-gray-300 flex-shrink-0" />
              <div className="w-16 h-12 flex items-center justify-center bg-gray-50 rounded-lg flex-shrink-0">
                <Image src={logo.data} alt={logo.name} width={64} height={48}
                  className="object-contain max-h-10 w-auto" unoptimized />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{logo.name}</p>
                <p className="text-xs text-gray-400">ลำดับ {idx + 1}</p>
              </div>
              <button onClick={() => setArchived(logo.id, true)}
                aria-label={`เก็บ ${logo.name} ไว้ในคลัง`}
                className="p-1.5 text-gray-300 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100">
                <Archive className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {archivedLogos.length > 0 && (
        <details className="border-t border-gray-200 pt-4">
          <summary className="cursor-pointer text-sm font-medium text-gray-600">คลังโลโก้ ({archivedLogos.length})</summary>
          <p className="text-xs text-gray-400 mt-1 mb-3">โลโก้ในคลังจะไม่แสดงบนหน้าจอหลัก และสามารถนำกลับมาใช้ได้ทุกเมื่อ</p>
          <div className="grid grid-cols-2 gap-3">
            {archivedLogos.map(logo => (
              <div key={logo.id} className="flex items-center gap-3 rounded-xl border border-gray-100 p-3 opacity-75">
                <div className="w-16 h-12 flex items-center justify-center bg-gray-50 rounded-lg flex-shrink-0">
                  <Image src={logo.data} alt={logo.name} width={64} height={48} className="object-contain max-h-10 w-auto" unoptimized />
                </div>
                <p className="flex-1 min-w-0 text-sm font-medium text-gray-700 truncate">{logo.name}</p>
                <button onClick={() => setArchived(logo.id, false)} aria-label={`นำ ${logo.name} กลับมาใช้`}
                  className="p-1.5 text-gray-400 hover:text-[#123B5D] hover:bg-slate-50 rounded-lg transition-colors">
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button onClick={() => deletePermanently(logo)} aria-label={`ลบ ${logo.name} ถาวร`}
                  className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  )
}
