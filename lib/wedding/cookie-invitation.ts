import 'server-only'

import { cookies } from 'next/headers'
import { createAdminClient } from '@/lib/supabase/admin'
import { hashInvitationToken, isInvitationTokenFormat } from '@/lib/wedding/tokens'

export async function getInvitationAccess() {
  const token = (await cookies()).get('wedding-invite')?.value
  if (!token || !isInvitationTokenFormat(token)) return null

  const { data, error } = await createAdminClient()
    .from('wedding_invitation_links')
    .select('id, revoked_at')
    .eq('token_hash', hashInvitationToken(token))
    .maybeSingle()

  if (error || !data || data.revoked_at) return null
  return { id: data.id as string, token }
}
