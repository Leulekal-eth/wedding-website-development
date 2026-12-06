import { cookies } from 'next/headers'
import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { isSameOriginRequest } from '@/lib/wedding/auth'
import { hashInvitationToken, isInvitationTokenFormat } from '@/lib/wedding/tokens'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) return json({ error: 'This request could not be verified.' }, 403)

  const token = (await cookies()).get('wedding-invite')?.value
  if (!token || !isInvitationTokenFormat(token)) return json({ error: 'Open the private invitation link for your household to reply.' }, 403)

  const body = await request.json().catch(() => null)
  if (!body || typeof body !== 'object') return json({ error: 'Please review the reply and try again.' }, 400)

  const { guestName, reply, guestCount, declineReason } = body as Record<string, unknown>
  if (typeof guestName !== 'string' || guestName.trim().length < 1 || guestName.trim().length > 120) {
    return json({ error: 'Enter a name of up to 120 characters.' }, 400)
  }

  if (reply !== 'accept' && reply !== 'decline') return json({ error: 'Choose a response before submitting.' }, 400)

  const count = reply === 'accept' ? Number(guestCount) : null
  if (reply === 'accept' && (!Number.isInteger(count) || count! < 1 || count! > 2)) {
    return json({ error: 'Select one or two attendees.' }, 400)
  }

  const reason = typeof declineReason === 'string' ? declineReason.trim() : ''
  if (reply === 'decline' && (reason.length < 1 || reason.length > 1000)) {
    return json({ error: 'Please include a brief reason for declining.' }, 400)
  }

  const { error } = await createAdminClient().rpc('submit_wedding_rsvp', {
    p_token_hash: hashInvitationToken(token),
    p_guest_name: guestName.trim(),
    p_response: reply,
    p_guest_count: count,
    p_decline_reason: reply === 'decline' ? reason : null,
  })

  if (error?.message.includes('invitation_unavailable')) {
    return json({ error: 'This household invitation has already been used or is no longer valid.' }, 409)
  }
  if (error?.code === '22023') return json({ error: 'Please review the reply and try again.' }, 400)
  if (error) return json({ error: 'Your reply could not be saved. Please try again.' }, 500)

  return json({ ok: true }, 201)
}
