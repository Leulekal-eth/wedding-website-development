import { NextResponse, type NextRequest } from 'next/server'
import { getWeddingAdminUser } from '@/lib/wedding/auth'
import { callGuestSheet } from '@/lib/wedding/guest-sheet'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const headers = { 'Cache-Control': 'no-store' }
  if (!await getWeddingAdminUser()) {
    return NextResponse.json({ error: 'Sign in with the authorized wedding admin account.' }, { status: 401, headers })
  }

  const { id } = await context.params
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: 'File not found.' }, { status: 404, headers })
  }

  const upload = await callGuestSheet<{ driveFileId: string } | null>('getWeddingUpload', { id }).catch(() => null)
  if (!upload?.driveFileId || !/^[a-zA-Z0-9_-]+$/.test(upload.driveFileId)) {
    return NextResponse.json({ error: 'File not found.' }, { status: 404, headers })
  }

  const driveUrl = new URL('https://drive.google.com/uc')
  driveUrl.searchParams.set('export', 'download')
  driveUrl.searchParams.set('id', upload.driveFileId)
  return NextResponse.redirect(driveUrl, { headers })
}
