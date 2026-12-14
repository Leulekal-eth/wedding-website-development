import { NextResponse } from 'next/server'
import { auth } from '@/auth'
import { isInvitationTokenFormat } from '@/lib/wedding/tokens'

export const proxy = auth((request) => {
  const token = request.nextUrl.pathname === '/' ? request.nextUrl.searchParams.get('invite') : null

  if (token !== null) {
    const cleanUrl = request.nextUrl.clone()
    cleanUrl.searchParams.delete('invite')
    const response = NextResponse.redirect(cleanUrl)
    response.cookies.set('wedding-invite', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    })

    if (isInvitationTokenFormat(token)) {
      response.cookies.set('wedding-invite', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 90 * 24 * 60 * 60,
      })
    }

    return response
  }

  return NextResponse.next()
})

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)'],
}
