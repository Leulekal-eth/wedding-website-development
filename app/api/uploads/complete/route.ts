import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { ALLOWED_UPLOAD_TYPES, getUploadWindowState, MAX_UPLOAD_BYTES } from '@/lib/wedding/constants'
import { getWeddingUploadAccess } from '@/lib/wedding/upload-access'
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
  const uploadId = typeof body?.uploadId === 'string' ? body.uploadId : ''
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(uploadId)) {
    return json({ error: 'Upload record not found.' }, 404)
  }

  const uploadAccess = await getWeddingUploadAccess()
  if (!uploadAccess) return json({ error: 'Submit your public RSVP before uploading memories.' }, 403)

  const supabase = createAdminClient()
  const { data: record, error: recordError } = await supabase
    .from('wedding_uploads')
    .select('id, storage_path, status, byte_size, mime_type')
    .eq('id', uploadId)
    .eq(uploadAccess.column, uploadAccess.id)
    .maybeSingle()

  if (recordError) return json({ error: 'Upload status could not be checked.' }, 500)
  if (!record) return json({ error: 'Upload record not found.' }, 404)
  if (record.status === 'uploaded') return json({ ok: true })

  const [folder, fileName] = record.storage_path.split('/')
  if (!folder || !fileName) return json({ error: 'Upload record not found.' }, 404)

  const { data: objects, error: listError } = await supabase.storage
    .from('wedding-media')
    .list(folder, { limit: 100, search: fileName })

  if (listError) return json({ error: 'Uploaded file could not be verified.' }, 500)
  const uploadedObject = objects?.find((object) => object.name === fileName)
  if (!uploadedObject) return json({ error: 'The file has not finished uploading yet.' }, 409)

  const actualSize = Number(uploadedObject.metadata?.size)
  const actualMimeType = uploadedObject.metadata?.mimetype
  const metadataMatches =
    Number.isSafeInteger(actualSize) &&
    actualSize > 0 &&
    actualSize <= MAX_UPLOAD_BYTES &&
    actualSize === record.byte_size &&
    typeof actualMimeType === 'string' &&
    ALLOWED_UPLOAD_TYPES.includes(actualMimeType as typeof ALLOWED_UPLOAD_TYPES[number]) &&
    actualMimeType === record.mime_type

  if (!metadataMatches) {
    await supabase.storage.from('wedding-media').remove([record.storage_path])
    return json({ error: 'The uploaded file did not match its validated size or file type.' }, 400)
  }

  const { data: finalizedRecord, error: updateError } = await supabase
    .from('wedding_uploads')
    .update({ status: 'uploaded' })
    .eq('id', uploadId)
    .eq(uploadAccess.column, uploadAccess.id)
    .eq('status', 'pending')
    .select('id')
    .maybeSingle()

  if (updateError) return json({ error: 'The file was uploaded but could not be finalized. Please retry.' }, 500)
  if (finalizedRecord) return json({ ok: true })

  const { data: currentRecord, error: currentRecordError } = await supabase
    .from('wedding_uploads')
    .select('status')
    .eq('id', uploadId)
    .eq(uploadAccess.column, uploadAccess.id)
    .maybeSingle()

  if (currentRecordError) return json({ error: 'Upload status could not be checked.' }, 500)
  if (currentRecord?.status === 'uploaded') return json({ ok: true })
  return json({ error: 'This upload was canceled before it could be finalized.' }, 409)
}
