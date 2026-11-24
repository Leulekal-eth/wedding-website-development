import 'server-only'

import { cookies } from 'next/headers'
import { createAdminClient } from '@/lib/supabase/admin'
import { hashInvitationToken, isInvitationTokenFormat } from '@/lib/wedding/tokens'

export async function getPublicRSVPSubmissionId() {
  const token = (await cookies()).get('wedding-public-rsvp')?.value
  if (!token || !isInvitationTokenFormat(token)) return null

  const { data, error } = await createAdminClient()
    .from('wedding_public_rsvp_submissions')
    .select('id')
    .eq('token_hash', hashInvitationToken(token))
    .maybeSingle()

  if (error || !data) return null
  return data.id as string
}
