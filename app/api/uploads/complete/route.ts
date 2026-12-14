import { NextResponse, type NextRequest } from 'next/server'
import { getUploadWindowState } from '@/lib/wedding/constants'
import { getWeddingUploadAccess } from '@/lib/wedding/upload-access'
import { GuestSheetError, callGuestSheet } from '@/lib/wedding/guest-sheet'
import { isSameOriginRequest } from '@/lib/wedding/auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) return json({ error: 'This request could not be verified.' }, 403)
  if (getUploadWindowState() !== 'open') return json({ error: 'Wedding photo uploads are not open.' }, 410)

  const body = await request.json().catch(() => null)
  const uploadId = typeof body?.uploadId === 'string' ? body.uploadId : ''
  const chunkCount = typeof body?.chunkCount === 'number' ? body.chunkCount : Number.NaN
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(uploadId) ||
      !Number.isInteger(chunkCount) || chunkCount < 1 || chunkCount > 20) {
    return json({ error: 'Upload record not found.' }, 404)
  }

  const uploadAccess = await getWeddingUploadAccess()
  if (!uploadAccess) return json({ error: 'Submit your public RSVP before uploading memories.' }, 403)
  try {
    await callGuestSheet('finalizeWeddingUpload', {
      uploadId,
      ownerType: uploadAccess.column === 'invitation_id' ? 'invitation' : 'public_submission',
      ownerId: uploadAccess.id,
      chunkCount,
    })
    return json({ ok: true })
  } catch (error) {
    if (error instanceof GuestSheetError && error.code === 'upload_not_found') return json({ error: 'The photo upload is incomplete. Please try again.' }, 404)
    if (error instanceof GuestSheetError && error.code === 'invalid_input') return json({ error: 'The uploaded photo did not match its validated type or size.' }, 400)
    return json({ error: 'The uploaded photo could not be finalized. Please retry.' }, 500)
  }
}
