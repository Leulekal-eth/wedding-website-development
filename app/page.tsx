import { cookies } from 'next/headers'
import { WeddingInvitation } from '@/components/wedding-invitation'
import { getInvitationState } from '@/lib/wedding/invitation-state'
import { getUploadWindowState } from '@/lib/wedding/constants'

export const dynamic = 'force-dynamic'

export default async function Page() {
  const inviteToken = (await cookies()).get('wedding-invite')?.value ?? null
  const invitationState = await getInvitationState(inviteToken)

  return <WeddingInvitation invitationState={invitationState} uploadWindowState={getUploadWindowState()} />
}
