import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getWeddingAdminUser } from '@/lib/wedding/auth'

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

  const supabase = createAdminClient()
  const { data: file, error } = await supabase
    .from('wedding_uploads')
    .select('storage_path, status')
    .eq('id', id)
    .maybeSingle()

  if (error || !file || file.status !== 'uploaded') {
    return NextResponse.json({ error: 'File not found.' }, { status: 404, headers })
  }

  const { data: signedFile, error: signError } = await supabase.storage
    .from('wedding-media')
    .createSignedUrl(file.storage_path, 60, { download: true })

  if (signError || !signedFile) {
    return NextResponse.json({ error: 'File download could not be prepared.' }, { status: 500, headers })
  }

  return NextResponse.redirect(signedFile.signedUrl, { headers })
}
