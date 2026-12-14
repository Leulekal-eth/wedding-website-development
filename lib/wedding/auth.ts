import 'server-only'

import { auth } from '@/auth'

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
  const allowedEmail = process.env.GOOGLE_ADMIN_EMAIL?.trim().toLowerCase()
  if (!allowedEmail) return null

  const session = await auth()
  const email = session?.user?.email?.trim().toLowerCase()

  if (!email || email !== allowedEmail) return null
  return session?.user ?? null
}
