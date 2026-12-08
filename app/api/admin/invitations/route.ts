import { NextResponse, type NextRequest } from 'next/server'
import { getWeddingAdminUser, isSameOriginRequest } from '@/lib/wedding/auth'
import { callGuestSheet } from '@/lib/wedding/guest-sheet'
import { createInvitationToken, hashInvitationToken } from '@/lib/wedding/tokens'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const headers = { 'Cache-Control': 'no-store' }
  if (!isSameOriginRequest(request)) return NextResponse.json({ error: 'This request could not be verified.' }, { status: 403, headers })
  if (!await getWeddingAdminUser()) return NextResponse.json({ error: 'Sign in with the authorized wedding admin account.' }, { status: 401, headers })

  const token = createInvitationToken()
  const invitation = await callGuestSheet<{ id: string } | null>('createInvitation', {
    tokenHash: hashInvitationToken(token),
  }).catch(() => null)

  if (!invitation) return NextResponse.json({ error: 'A new household link could not be created.' }, { status: 500, headers })

  const inviteUrl = new URL('/', request.url)
  inviteUrl.searchParams.set('invite', token)
  return NextResponse.json({ id: invitation.id, url: inviteUrl.toString() }, { headers })
}
