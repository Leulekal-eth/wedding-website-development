'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { ArrowRight, LockKeyhole } from 'lucide-react'

type AdminAccessPanelProps = {
  authError: boolean
  configurationMissing: boolean
}

export function AdminAccessPanel({ authError, configurationMissing }: AdminAccessPanelProps) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function handleGoogleSignIn() {
    setPending(true)
    setError('')
    try {
      await signIn('google', { redirectTo: '/admin' })
      setPending(false)
    } catch {
      setError('Google sign-in could not be started. Please try again.')
      setPending(false)
    }
  }

  return (
    <main className="admin-shell">
      <header className="admin-header">
        <a className="admin-brand" href="/" aria-label="Return to the wedding invitation">
          <span className="footer-monogram">A <span>&amp;</span> R</span>
          <span>Wedding administration</span>
        </a>
      </header>
      <section className="admin-access-card" aria-labelledby="admin-access-title">
        <span className="admin-lock-mark" aria-hidden="true"><LockKeyhole size={18} /></span>
        <p className="eyebrow">Private area</p>
        <h1 id="admin-access-title">Host sign in</h1>
        <p className="admin-access-copy">Sign in with the authorized Google account to review replies and manage household invitation links.</p>
        {(authError || error) && <p className="admin-alert admin-alert-error" role="alert">{error || 'That Google account is not authorized to manage the wedding invitation. Sign in with the host account.'}</p>}
        {configurationMissing ? (
          <p className="admin-access-copy">Google sign-in has not been configured for this project.</p>
        ) : (
          <button className="admin-button" type="button" onClick={handleGoogleSignIn} disabled={pending}>
            {pending ? 'Connecting to Google…' : 'Continue with Google'}
            {!pending && <ArrowRight size={15} aria-hidden="true" />}
          </button>
        )}
      </section>
    </main>
  )
}
