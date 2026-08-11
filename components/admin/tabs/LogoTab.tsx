'use client'

import { useState, useEffect, useRef } from 'react'
import Image from 'next/image'
import { Upload, Trash2, GripVertical, Loader2 } from 'lucide-react'
import type { Logo } from '@/lib/types'

export default function LogoTab() {
  const [logos, setLogos] = useState<Logo[]>([])
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const dragIdx = useRef<number | null>(null)

  const fetchLogos = async () => {
    const data = await fetch('/api/logos').then(r => r.json())
    setLogos(data)
  }

  useEffect(() => {
    const id = window.setTimeout(fetchLogos, 0)
    return () => window.clearTimeout(id)
  }, [])

  const handleUpload = async (files: FileList | null) => {
    if (!files) return
    setUploading(true)
    for (const file of Array.from(files)) {
      const data = await new Promise<string>((resolve) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result as string)
        reader.readAsDataURL(file)
      })
      await fetch('/api/logos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data, name: file.name.replace(/\.[^.]+$/, '') }),
      })
    }
    setUploading(false)
    fetchLogos()
    if (fileRef.current) fileRef.current.value = ''
  }

  const deleteLogo = async (id: string) => {
    await fetch(`/api/logos/${id}`, { method: 'DELETE' })
    fetchLogos()
  }

  const reorder = async (newOrder: Logo[]) => {
    setLogos(newOrder)
    await fetch('/api/logos', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newOrder.map((l, i) => ({ ...l, order: i }))),
    })
  }

  const onDragStart = (idx: number) => { dragIdx.current = idx }
  const onDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault()
    if (dragIdx.current === null || dragIdx.current === idx) return
    const arr = [...logos]
    const [m] = arr.splice(dragIdx.current, 1)
    arr.splice(idx, 0, m)
    dragIdx.current = idx
    setLogos(arr)
  }
  const onDrop = () => { reorder(logos); dragIdx.current = null }

  return (
    <div className="space-y-4 max-w-2xl">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold text-gray-900">โลโก้ ({logos.length})</h3>
        <div>
          <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={e => handleUpload(e.target.files)} />
          <button onClick={() => fileRef.current?.click()} disabled={uploading}
            className="flex items-center gap-2 px-4 py-2 text-sm rounded-xl text-white font-medium"
            style={{ background: '#123B5D' }}>
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            อัปโหลด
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
        <p className="text-xs text-gray-400 mt-1">รองรับ PNG, SVG, JPG · พื้นหลังโปร่งใสแนะนำ</p>
      </div>

      {logos.length === 0 ? (
        <p className="text-center text-gray-400 text-sm py-4">ยังไม่มีโลโก้</p>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {logos.map((logo, idx) => (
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
              <button onClick={() => deleteLogo(logo.id)}
                className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
