import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getWeddingAdminUser, isSameOriginRequest } from '@/lib/wedding/auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const headers = { 'Cache-Control': 'no-store' }
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: 'This request could not be verified.' }, { status: 403, headers })
  if (!await getWeddingAdminUser()) return NextResponse.json({ error: 'Sign in with the authorized wedding admin account.' }, { status: 401, headers })

  const { id } = await context.params
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: 'Invitation not found.' }, { status: 404, headers })
  }

  const { data, error } = await createAdminClient()
    .from('wedding_invitation_links')
    .update({ revoked_at: new Date().toISOString() })
    .eq('id', id)
    .is('revoked_at', null)
    .select('id')
    .maybeSingle()

  if (error) return NextResponse.json({ error: 'The household link could not be revoked.' }, { status: 500, headers })
  if (!data) return NextResponse.json({ error: 'Invitation not found.' }, { status: 404, headers })

  return NextResponse.json({ ok: true }, { headers })
}
