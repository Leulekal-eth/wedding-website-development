import { WeddingInvitation } from '@/components/wedding-invitation'
import { getUploadWindowState } from '@/lib/wedding/constants'

export const dynamic = 'force-dynamic'

export default function Page() {
  return <WeddingInvitation uploadWindowState={getUploadWindowState()} />
}
