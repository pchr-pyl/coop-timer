import { NextRequest, NextResponse } from 'next/server'
import { deleteEventArchive, getEventArchives, saveEventArchive } from '@/lib/store'
import type { EventData } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function GET() {
  return NextResponse.json(await getEventArchives())
}

export async function POST(req: NextRequest) {
  const { name, event } = await req.json() as { name?: string; event: EventData }
  const archive = await saveEventArchive(name?.trim() || event.name || 'ชุดข้อมูลงาน', event)
  return NextResponse.json(archive)
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing archive id' }, { status: 400 })
  await deleteEventArchive(id)
  return NextResponse.json({ ok: true })
}
