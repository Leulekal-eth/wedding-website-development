import { randomUUID } from 'node:crypto'
import { NextResponse, type NextRequest } from 'next/server'
import { CEREMONY_PHOTO_TYPES, MAX_PHOTOS_PER_INVITATION, MAX_UPLOAD_BYTES, getUploadWindowState } from '@/lib/wedding/constants'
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
  const uploadWindow = getUploadWindowState()
  if (uploadWindow === 'upcoming') return json({ error: 'Wedding uploads open Tuesday, January 12, 2027 at midnight Ethiopia time.' }, 403)
  if (uploadWindow === 'closed') return json({ error: 'The wedding media upload period has ended.' }, 410)

  const body = await request.json().catch(() => null)
  const fileName = typeof body?.fileName === 'string' ? body.fileName.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 255) : ''
  const mimeType = typeof body?.mimeType === 'string' ? body.mimeType : ''
  const byteSize = typeof body?.byteSize === 'number' ? body.byteSize : Number.NaN

  if (!fileName || !CEREMONY_PHOTO_TYPES.includes(mimeType as typeof CEREMONY_PHOTO_TYPES[number])) {
    return json({ error: 'Choose a supported ceremony photo.' }, 400)
  }
  if (!Number.isInteger(byteSize) || byteSize < 1 || byteSize > MAX_UPLOAD_BYTES) {
    return json({ error: 'Each file must be no larger than 40 MB.' }, 413)
  }

  const uploadAccess = await getWeddingUploadAccess()
  if (!uploadAccess) return json({ error: 'Submit your public RSVP before uploading memories.' }, 403)
  const adminEmail = process.env.GOOGLE_ADMIN_EMAIL?.trim().toLowerCase()
  if (!adminEmail) return json({ error: 'Photo uploads are not configured.' }, 503)

  try {
    const upload = await callGuestSheet<{ id: string; chunkSize: number }>('reserveWeddingUpload', {
      id: randomUUID(),
      ownerType: uploadAccess.column === 'invitation_id' ? 'invitation' : 'public_submission',
      ownerId: uploadAccess.id,
      fileName,
      mimeType,
      byteSize,
      adminEmail,
    })
    return json({ uploadId: upload.id, chunkSize: upload.chunkSize })
  } catch (error) {
    if (error instanceof GuestSheetError && error.code === 'upload_limit_reached') {
      return json({ error: `Each household may upload up to ${MAX_PHOTOS_PER_INVITATION} ceremony photos.` }, 409)
    }
    if (error instanceof GuestSheetError && error.code === 'invalid_input') {
      return json({ error: 'Choose a supported ceremony photo.' }, 400)
    }
    return json({ error: 'The upload could not be prepared. Please try again.' }, 500)
  }
}
