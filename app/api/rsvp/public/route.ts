import { cookies } from 'next/headers'
import { after, NextResponse, type NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { isSameOriginRequest } from '@/lib/wedding/auth'
import { syncRSVPToSheet } from '@/lib/wedding/google-sheets'
import { hashInvitationToken, isInvitationTokenFormat } from '@/lib/wedding/tokens'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) return json({ error: 'This request could not be verified.' }, 403)

  const body = await request.json().catch(() => null)
  if (!body || typeof body !== 'object') return json({ error: 'Please review the guest names and try again.' }, 400)

  const input = body as Record<string, unknown>
  const guestNames = Array.isArray(input.guestNames)
    ? input.guestNames.map((name) => typeof name === 'string' ? name.trim() : '')
    : []
  const reply = input.reply
  const declineReason = typeof input.declineReason === 'string' ? input.declineReason.trim() : ''
  const token = typeof input.submissionToken === 'string' ? input.submissionToken : ''

  if (!isInvitationTokenFormat(token)) return json({ error: 'Refresh the page and try submitting again.' }, 400)
  if (guestNames.length < 1 || guestNames.length > 2 || guestNames.some((name) => name.length < 1 || name.length > 120)) {
    return json({ error: 'Enter a full name for each guest. You may register up to two people.' }, 400)
  }
  if (reply !== 'accept' && reply !== 'decline') return json({ error: 'Choose a response before submitting.' }, 400)
  if (reply === 'decline' && (declineReason.length < 1 || declineReason.length > 1000)) {
    return json({ error: 'Please include a brief reason for declining.' }, 400)
  }

  const submissionTokenHash = hashInvitationToken(token)
  const supabase = createAdminClient()
  const successResponse = (status: number) => {
    const response = json({ ok: true }, status)
    response.cookies.set('wedding-public-rsvp', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 180,
    })
    return response
  }
  const cookieStore = await cookies()
  const priorToken = cookieStore.get('wedding-public-rsvp')?.value
  if (priorToken && isInvitationTokenFormat(priorToken)) {
    const { data: existing } = await supabase
      .from('wedding_public_rsvp_submissions')
      .select('id')
      .eq('token_hash', hashInvitationToken(priorToken))
      .maybeSingle()
    if (existing) {
      if (hashInvitationToken(priorToken) === submissionTokenHash) return successResponse(200)
      return json({ error: 'A reply has already been received from this browser. Thank you.' }, 409)
    }
  }

  const { error } = await supabase.rpc('submit_public_wedding_rsvp', {
    p_token_hash: submissionTokenHash,
    p_guest_names: guestNames,
    p_response: reply,
    p_decline_reason: reply === 'decline' ? declineReason : null,
  })

  if (error?.code === '23505') {
    const { data: existing } = await supabase
      .from('wedding_public_rsvp_submissions')
      .select('id')
      .eq('token_hash', submissionTokenHash)
      .maybeSingle()
    if (existing) return successResponse(200)
    return json({ error: 'This reply has already been submitted.' }, 409)
  }
  if (error?.code === '22023') return json({ error: 'Please review the guest names and reply and try again.' }, 400)
  if (error) return json({ error: 'Your reply could not be saved. Please try again.' }, 500)

  after(() => syncRSVPToSheet({ guestNames, reply, declineReason }))
  return successResponse(201)
}
