import type { Metadata } from 'next'
import { auth } from '@/auth'
import { AdminAccessPanel } from '@/components/admin-access-panel'
import { AdminDashboard, type AdminDashboardProps } from '@/components/admin-dashboard'
import { callGuestSheet, type GuestSheetSnapshot } from '@/lib/wedding/guest-sheet'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Wedding administration | Atnatewos & Rekik',
  robots: { index: false, follow: false },
}

type AdminPageProps = {
  searchParams: Promise<{ auth?: string | string[]; error?: string | string[] }>
}

export default async function AdminPage({ searchParams }: AdminPageProps) {
  const params = await searchParams
  const session = await auth()
  const userEmail = session?.user?.email?.trim().toLowerCase() ?? ''
  const adminEmail = process.env.GOOGLE_ADMIN_EMAIL?.trim().toLowerCase() ?? ''
  const isAdmin = Boolean(userEmail && adminEmail && userEmail === adminEmail)

  if (!isAdmin) {
    return (
      <AdminAccessPanel
        authError={params.auth === 'error' || Boolean(params.error)}
        configurationMissing={!adminEmail || !process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET}
      />
    )
  }

  const guestData = await callGuestSheet<GuestSheetSnapshot>('listGuestData').catch(() => null)
  const dashboardProps: AdminDashboardProps = {
    adminEmail: session?.user?.email ?? '',
    invitations: (guestData?.invitations ?? []) as unknown as AdminDashboardProps['invitations'],
    publicSubmissions: (guestData?.publicSubmissions ?? []) as unknown as AdminDashboardProps['publicSubmissions'],
    uploads: (guestData?.uploads ?? []) as unknown as AdminDashboardProps['uploads'],
    hasLoadError: !guestData,
  }

  return <AdminDashboard {...dashboardProps} />
}
