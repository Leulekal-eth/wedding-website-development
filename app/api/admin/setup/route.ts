import { createClient } from '@supabase/supabase-js'
import { NextResponse, type NextRequest } from 'next/server'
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
    return NextResponse.json({ error: 'Enter a valid email and a password of at least eight characters.' }, { status: 400, headers })
  }

  const allowedEmail = process.env.WEDDING_ADMIN_EMAIL?.trim().toLowerCase()
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!allowedEmail || !supabaseUrl || !publishableKey) {
    return NextResponse.json({ error: 'Admin setup is not available yet.' }, { status: 503, headers })
  }

  if (email === allowedEmail) {
    const supabase = createClient(supabaseUrl, publishableKey, {
      auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    })
    const redirectTo = process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ?? new URL('/auth/callback', request.url).toString()
    await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: redirectTo },
    })
  }

  return NextResponse.json({ message: 'If this is the authorized admin address, a confirmation email will be sent.' }, { headers })
}
