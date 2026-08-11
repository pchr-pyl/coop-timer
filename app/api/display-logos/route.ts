import { NextResponse } from 'next/server'
import { getActiveLogos } from '@/lib/store'

export const dynamic = 'force-dynamic'

export async function GET() {
  const response = NextResponse.json(await getActiveLogos())
  response.headers.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300')
  return response
}
