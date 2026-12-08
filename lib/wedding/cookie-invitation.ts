import 'server-only'

import { cookies } from 'next/headers'
import { lookupInvitationByToken } from '@/lib/wedding/invitation-state'
import { isInvitationTokenFormat } from '@/lib/wedding/tokens'

export async function getInvitationAccess() {
  const token = (await cookies()).get('wedding-invite')?.value
  if (!token || !isInvitationTokenFormat(token)) return null

  try {
    const invitation = await lookupInvitationByToken(token)
    if (!invitation || invitation.revokedAt) return null
    return { id: invitation.id, token }
  } catch {
    return null
  }
}
