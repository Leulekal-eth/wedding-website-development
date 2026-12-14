import { NextResponse, type NextRequest } from 'next/server'
import { getWeddingUploadAccess } from '@/lib/wedding/upload-access'
import { GuestSheetError, callGuestSheet } from '@/lib/wedding/guest-sheet'
import { isSameOriginRequest } from '@/lib/wedding/auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) return json({ error: 'This request could not be verified.' }, 403)

  const body = await request.json().catch(() => null)
  const uploadId = typeof body?.uploadId === 'string' ? body.uploadId : ''
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(uploadId)) {
    return json({ error: 'Upload record not found.' }, 404)
  }

  const uploadAccess = await getWeddingUploadAccess()
  if (!uploadAccess) return json({ error: 'Submit your public RSVP before managing uploads.' }, 403)
  try {
    await callGuestSheet('cancelWeddingUpload', {
      uploadId,
      ownerType: uploadAccess.column === 'invitation_id' ? 'invitation' : 'public_submission',
      ownerId: uploadAccess.id,
    })
    return json({ ok: true })
  } catch (error) {
    if (error instanceof GuestSheetError && error.code === 'upload_not_found') return json({ error: 'Upload record not found.' }, 404)
    return json({ error: 'The failed upload could not be cleared.' }, 500)
  }
}
