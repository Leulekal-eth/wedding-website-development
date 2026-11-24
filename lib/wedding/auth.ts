import 'server-only'

import { createClient } from '@/lib/supabase/server'

export function isSameOriginRequest(request: Request) {
  const origin = request.headers.get('origin')
  if (origin) {
    try {
      if (new URL(origin).origin === new URL(request.url).origin) return true
    } catch {
      return false
    }
  }

  return request.headers.get('sec-fetch-site') === 'same-origin'
}

export async function getWeddingAdminUser() {
  const allowedEmail = process.env.WEDDING_ADMIN_EMAIL?.trim().toLowerCase()
  if (!allowedEmail) return null

  const supabase = await createClient()
  const { data, error } = await supabase.auth.getUser()
  const email = data.user?.email?.trim().toLowerCase()

  if (error || !email || email !== allowedEmail) return null
  return data.user
}
