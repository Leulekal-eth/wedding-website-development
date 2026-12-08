import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { AdminAccessPanel } from '@/components/admin-access-panel'
import { AdminDashboard, type AdminDashboardProps } from '@/components/admin-dashboard'
import { callGuestSheet, type GuestSheetSnapshot } from '@/lib/wedding/guest-sheet'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Wedding administration | Atnatewos & Rekik',
  robots: { index: false, follow: false },
}

type AdminPageProps = {
  searchParams: Promise<{ auth?: string | string[] }>
}

export default async function AdminPage({ searchParams }: AdminPageProps) {
  const params = await searchParams
  const authError = params.auth === 'error'
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const adminEmail = process.env.WEDDING_ADMIN_EMAIL?.trim().toLowerCase()
  const isAdmin = Boolean(user?.email && adminEmail && user.email.trim().toLowerCase() === adminEmail)

  if (!isAdmin) {
    return <AdminAccessPanel unauthorized={Boolean(user)} authError={authError} configurationMissing={!adminEmail} />
  }

  const [guestData, uploadResult] = await Promise.all([
    callGuestSheet<GuestSheetSnapshot>('listGuestData').catch(() => null),
    createAdminClient()
      .from('wedding_uploads')
      .select('id, original_name, mime_type, byte_size, status, created_at')
      .eq('status', 'uploaded')
      .order('created_at', { ascending: false })
      .limit(250),
  ])

  const dashboardProps: AdminDashboardProps = {
    adminEmail: user?.email ?? '',
    invitations: (guestData?.invitations ?? []) as unknown as AdminDashboardProps['invitations'],
    publicSubmissions: (guestData?.publicSubmissions ?? []) as unknown as AdminDashboardProps['publicSubmissions'],
    uploads: (uploadResult.data ?? []) as unknown as AdminDashboardProps['uploads'],
    hasLoadError: Boolean(!guestData || uploadResult.error),
  }

  return <AdminDashboard {...dashboardProps} />
}
