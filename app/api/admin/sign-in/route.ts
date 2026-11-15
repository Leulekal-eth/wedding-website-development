import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isSameOriginRequest } from '@/lib/wedding/auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const headers = { 'Cache-Control': 'no-store' }
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'This request could not be verified.' }, { status: 403, headers })
  }

  const body = await request.json().catch(() => null)
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body?.password === 'string' ? body.password : ''
  if (!email || email.length > 320 || password.length < 8 || password.length > 128) {
    return NextResponse.json({ error: 'Enter a valid email and password.' }, { status: 400, headers })
  }

  const allowedEmail = process.env.WEDDING_ADMIN_EMAIL?.trim().toLowerCase()
  if (!allowedEmail) {
    return NextResponse.json({ error: 'Admin sign-in is not configured.' }, { status: 503, headers })
  }
  if (email !== allowedEmail) {
    return NextResponse.json({ error: 'Unable to sign in with these credentials.' }, { status: 401, headers })
  }

  try {
    const supabase = await createClient()
    const { error } = await supabase.auth.signInWithPassword({ email, password })

    if (error?.code === 'email_not_confirmed') {
      return NextResponse.json({ error: 'Please confirm the admin email address before signing in.' }, { status: 403, headers })
    }
    if (error?.status === 429) {
      return NextResponse.json({ error: 'Too many sign-in attempts. Please wait before trying again.' }, { status: 429, headers })
    }
    if (error) {
      return NextResponse.json({ error: 'Unable to sign in with these credentials.' }, { status: 401, headers })
    }

    return NextResponse.json({ ok: true }, { headers })
  } catch {
    return NextResponse.json({ error: 'The sign-in service could not be reached. Please try again.' }, { status: 503, headers })
  }
}
