import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { getWeddingAdminUser, isSameOriginRequest } from '@/lib/wedding/auth'
import { createInvitationToken, hashInvitationToken } from '@/lib/wedding/tokens'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const headers = { 'Cache-Control': 'no-store' }
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: 'This request could not be verified.' }, { status: 403, headers })
  if (!await getWeddingAdminUser()) return NextResponse.json({ error: 'Sign in with the authorized wedding admin account.' }, { status: 401, headers })

  const token = createInvitationToken()
  const { data, error } = await createAdminClient()
    .from('wedding_invitation_links')
    .insert({ token_hash: hashInvitationToken(token) })
    .select('id')
    .single()

  if (error || !data) return NextResponse.json({ error: 'A new household link could not be created.' }, { status: 500, headers })

  const inviteUrl = new URL('/', request.url)
  inviteUrl.searchParams.set('invite', token)
  return NextResponse.json({ id: data.id, url: inviteUrl.toString() }, { headers })
}
