import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getInvitationAccess } from '@/lib/wedding/cookie-invitation'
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

  const invitation = await getInvitationAccess()
  if (!invitation) return json({ error: 'Open the valid household invitation link to manage this upload.' }, 403)

  const supabase = createAdminClient()
  const { data: record, error: recordError } = await supabase
    .from('wedding_uploads')
    .select('id, storage_path, status')
    .eq('id', uploadId)
    .eq('invitation_id', invitation.id)
    .maybeSingle()

  if (recordError) return json({ error: 'Upload status could not be checked.' }, 500)
  if (!record || record.status === 'uploaded') return json({ ok: true })

  const { data: deletedRecord, error: deleteError } = await supabase
    .from('wedding_uploads')
    .delete()
    .eq('id', uploadId)
    .eq('invitation_id', invitation.id)
    .eq('status', 'pending')
    .select('id')
    .maybeSingle()

  if (deleteError) return json({ error: 'The failed upload could not be cleared.' }, 500)
  if (!deletedRecord) return json({ ok: true })

  const [folder, fileName] = record.storage_path.split('/')
  if (folder !== invitation.id || fileName !== uploadId) {
    return json({ error: 'Upload record not found.' }, 404)
  }

  const { data: objects, error: listError } = await supabase.storage
    .from('wedding-media')
    .list(folder, { limit: 100, search: fileName })

  if (listError) return json({ error: 'The failed upload was cleared, but its stored file could not be checked.' }, 500)
  if (objects?.some((object) => object.name === fileName)) {
    const { error: removeError } = await supabase.storage.from('wedding-media').remove([record.storage_path])
    if (removeError) return json({ error: 'The failed upload was cleared, but its stored file could not be removed.' }, 500)
  }

  return json({ ok: true })
}
