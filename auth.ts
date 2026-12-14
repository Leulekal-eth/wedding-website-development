import NextAuth from 'next-auth'
import Google from 'next-auth/providers/google'

const adminEmail = process.env.GOOGLE_ADMIN_EMAIL?.trim().toLowerCase()

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  ],
  session: { strategy: 'jwt' },
  pages: {
    signIn: '/admin',
    error: '/admin?auth=error',
  },
  callbacks: {
    async signIn({ user, profile }) {
      const email = user.email?.trim().toLowerCase()
      return Boolean(
        adminEmail &&
        email &&
        email === adminEmail &&
        profile &&
        'email_verified' in profile &&
        profile.email_verified === true,
      )
    },
  },
})
