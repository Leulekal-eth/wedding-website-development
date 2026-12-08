import 'server-only'

import { type InvitationState } from '@/lib/wedding/constants'
import { callGuestSheet } from '@/lib/wedding/guest-sheet'
import { hashInvitationToken, isInvitationTokenFormat } from '@/lib/wedding/tokens'

export type InvitationLookup = {
  id: string
  usedAt: string | null
  revokedAt: string | null
}

export function lookupInvitationByToken(token: string) {
  return callGuestSheet<InvitationLookup | null>('getInvitation', { tokenHash: hashInvitationToken(token) })
}

export async function getInvitationState(token: string | null): Promise<InvitationState> {
  if (!token) return 'missing'
  if (!isInvitationTokenFormat(token)) return 'invalid'

  try {
    const invitation = await lookupInvitationByToken(token)
    if (!invitation) return 'invalid'
    if (invitation.revokedAt) return 'revoked'
    return invitation.usedAt ? 'used' : 'active'
  } catch {
    return 'unavailable'
  }
}
