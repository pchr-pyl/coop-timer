import { NextRequest, NextResponse } from 'next/server'
import { deleteLogo, setLogoArchived } from '@/lib/store'

export const dynamic = 'force-dynamic'

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (req.nextUrl.searchParams.get('permanent') === 'true') {
    return NextResponse.json({ ok: await deleteLogo(id) })
  }
  return NextResponse.json({ ok: await setLogoArchived(id, true) })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { isArchived } = await req.json()
  if (typeof isArchived !== 'boolean') return NextResponse.json({ error: 'Invalid archive state' }, { status: 400 })
  return NextResponse.json({ ok: await setLogoArchived(id, isArchived) })
}
