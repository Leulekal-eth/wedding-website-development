import 'server-only'

import { createAdminClient } from '@/lib/supabase/admin'
import { type InvitationState } from '@/lib/wedding/constants'
import { hashInvitationToken, isInvitationTokenFormat } from '@/lib/wedding/tokens'

export async function getInvitationState(token: string | null): Promise<InvitationState> {
  if (!token) return 'missing'
  if (!isInvitationTokenFormat(token)) return 'invalid'

  try {
    const { data, error } = await createAdminClient()
      .from('wedding_invitation_links')
      .select('id, used_at, revoked_at')
      .eq('token_hash', hashInvitationToken(token))
      .maybeSingle()

    if (error) return 'unavailable'
    if (!data) return 'invalid'
    if (data.revoked_at) return 'revoked'
    return data.used_at ? 'used' : 'active'
  } catch {
    return 'unavailable'
  }
}
