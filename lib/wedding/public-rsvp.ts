import 'server-only'

import { cookies } from 'next/headers'
import { callGuestSheet } from '@/lib/wedding/guest-sheet'
import { hashInvitationToken, isInvitationTokenFormat } from '@/lib/wedding/tokens'

export function findPublicSubmission(tokenHash: string) {
  return callGuestSheet<{ id: string } | null>('getPublicSubmission', { tokenHash })
}

export async function getPublicRSVPSubmissionId() {
  const token = (await cookies()).get('wedding-public-rsvp')?.value
  if (!token || !isInvitationTokenFormat(token)) return null

  try {
    const submission = await findPublicSubmission(hashInvitationToken(token))
    return submission?.id ?? null
  } catch {
    return null
  }
}
