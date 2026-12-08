import type { Metadata } from 'next'
import { VenuePage } from '@/components/venue-page'

export const metadata: Metadata = {
  title: 'The church | Atnatewos & Rekik',
  description: 'Find the church in Addis Ababa where Atnatewos and Rekik will celebrate their wedding ceremony.',
}

export default function Page() {
  return <VenuePage />
}
