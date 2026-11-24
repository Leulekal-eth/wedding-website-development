import 'server-only'

import { getInvitationAccess } from '@/lib/wedding/cookie-invitation'
import { getPublicRSVPSubmissionId } from '@/lib/wedding/public-rsvp'

export async function getWeddingUploadAccess() {
  const invitation = await getInvitationAccess()
  if (invitation) return { column: 'invitation_id' as const, id: invitation.id }

  const submissionId = await getPublicRSVPSubmissionId()
  if (submissionId) return { column: 'public_submission_id' as const, id: submissionId }

  return null
}
