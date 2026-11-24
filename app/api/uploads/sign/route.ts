import { randomUUID } from 'node:crypto'
import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { CEREMONY_PHOTO_TYPES, MAX_PHOTOS_PER_INVITATION, MAX_UPLOAD_BYTES, getUploadWindowState } from '@/lib/wedding/constants'
import { getInvitationAccess } from '@/lib/wedding/cookie-invitation'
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

  const invitation = await getInvitationAccess()
  if (!invitation) return json({ error: 'Open the valid household invitation link to upload media.' }, 403)

  const supabase = createAdminClient()
  const uploadId = randomUUID()
  const storagePath = `${invitation.id}/${uploadId}`
  const { data: upload, error: signError } = await supabase.storage
    .from('wedding-media')
    .createSignedUploadUrl(storagePath, { upsert: false })

  if (signError || !upload) return json({ error: 'A secure upload could not be prepared.' }, 500)

  const { error: insertError } = await supabase.from('wedding_uploads').insert({
    id: uploadId,
    invitation_id: invitation.id,
    storage_path: storagePath,
    original_name: fileName,
    mime_type: mimeType,
    byte_size: byteSize,
    status: 'pending',
  })

  if (insertError?.message.includes('photo_limit_reached')) {
    return json({ error: `Each household may upload up to ${MAX_PHOTOS_PER_INVITATION} ceremony photos.` }, 409)
  }
  if (insertError) return json({ error: 'The upload could not be prepared. Please try again.' }, 500)

  return json({ uploadId, path: storagePath, token: upload.token })
}
