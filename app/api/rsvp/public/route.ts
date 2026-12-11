import { cookies } from 'next/headers'
import { NextResponse, type NextRequest } from 'next/server'
import { isSameOriginRequest } from '@/lib/wedding/auth'
import { GuestSheetError, callGuestSheet } from '@/lib/wedding/guest-sheet'
import { findPublicSubmission, type PublicSubmissionRecord } from '@/lib/wedding/public-rsvp'
import { hashInvitationToken, isInvitationTokenFormat } from '@/lib/wedding/tokens'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const COOKIE_NAME = 'wedding-public-rsvp'

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
}

function sheetFailure(error: unknown, action: string) {
  const code = error instanceof GuestSheetError ? error.code : 'unavailable'
  if (!(error instanceof GuestSheetError)) console.error(`[rsvp/public] ${action} unexpected error:`, error)
  return json({
    ok: false,
    code: code === 'misconfigured' || code === 'unauthorized' ? 'server_misconfigured' : code === 'busy' ? 'busy' : 'sheet_unavailable',
    error: 'Your reply could not be saved. Please try again.',
  }, code === 'busy' ? 503 : 502)
}

/** Returns the reply already recorded for this browser (read from the Sheet), so the UI can sync on load. */
export async function GET() {
  const token = (await cookies()).get(COOKIE_NAME)?.value
  if (!token || !isInvitationTokenFormat(token)) return json({ ok: true, submission: null })

  try {
    const submission = await findPublicSubmission(hashInvitationToken(token))
    return json({ ok: true, submission })
  } catch (error) {
    return sheetFailure(error, 'GET')
  }
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) return json({ ok: false, code: 'forbidden', error: 'This request could not be verified.' }, 403)

  const body = await request.json().catch(() => null)
  if (!body || typeof body !== 'object') return json({ ok: false, code: 'invalid_input', error: 'Please review the guest names and try again.' }, 400)

  const input = body as Record<string, unknown>
  const guestNames = Array.isArray(input.guestNames)
    ? input.guestNames.map((name) => typeof name === 'string' ? name.trim() : '')
    : []
  const reply = input.reply
  const declineReason = typeof input.declineReason === 'string' ? input.declineReason.trim() : ''
  const token = typeof input.submissionToken === 'string' ? input.submissionToken : ''

  if (!isInvitationTokenFormat(token)) return json({ ok: false, code: 'invalid_token', error: 'Refresh the page and try submitting again.' }, 400)
  if (guestNames.length < 1 || guestNames.length > 2 || guestNames.some((name) => name.length < 1 || name.length > 120)) {
    return json({ ok: false, code: 'invalid_input', error: 'Enter a full name for each guest. You may register up to two people.' }, 400)
  }
  if (reply !== 'accept' && reply !== 'decline') return json({ ok: false, code: 'invalid_input', error: 'Choose a response before submitting.' }, 400)
  if (reply === 'decline' && (declineReason.length < 1 || declineReason.length > 1000)) {
    return json({ ok: false, code: 'invalid_input', error: 'Please include a brief reason for declining.' }, 400)
  }

  const submissionTokenHash = hashInvitationToken(token)
  const successResponse = (submission: PublicSubmissionRecord | null, status: number, cookieToken = token) => {
    const response = json({ ok: true, submission }, status)
    response.cookies.set(COOKIE_NAME, cookieToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 180,
    })
    return response
  }

  const priorToken = (await cookies()).get(COOKIE_NAME)?.value

  try {
    if (priorToken && isInvitationTokenFormat(priorToken)) {
      const priorHash = hashInvitationToken(priorToken)
      const existing = await findPublicSubmission(priorHash)
      if (existing) {
        if (priorHash === submissionTokenHash) return successResponse(existing, 200)
        return json({ ok: false, code: 'already_replied', submission: existing, error: 'A reply has already been received from this browser. Thank you.' }, 409)
      }
    }

    const saved = await callGuestSheet<PublicSubmissionRecord>('submitPublicRsvp', {
      tokenHash: submissionTokenHash,
      guestNames,
      response: reply,
      declineReason: reply === 'decline' ? declineReason : null,
    })
    if (!saved?.id) {
      console.error('[rsvp/public] submitPublicRsvp returned ok without a record id:', saved)
      return json({ ok: false, code: 'not_confirmed', error: 'Your reply could not be confirmed. Please try again.' }, 502)
    }
    return successResponse(saved, 201)
  } catch (error) {
    if (error instanceof GuestSheetError && error.code === 'duplicate') {
      // Same token retried after a lost response: the first attempt was saved, so treat as success.
      const existing = await findPublicSubmission(submissionTokenHash).catch(() => null)
      if (existing) return successResponse(existing, 200)
      return json({ ok: false, code: 'already_replied', error: 'This reply has already been submitted.' }, 409)
    }
    if (error instanceof GuestSheetError && error.code === 'invalid_input') {
      return json({ ok: false, code: 'invalid_input', error: 'Please review the guest names and reply and try again.' }, 400)
    }
    return sheetFailure(error, 'POST')
  }
}
