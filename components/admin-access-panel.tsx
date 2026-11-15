'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, LockKeyhole } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

type AdminAccessPanelProps = {
  unauthorized: boolean
  authError: boolean
  configurationMissing: boolean
}

export function AdminAccessPanel({ unauthorized, authError, configurationMissing }: AdminAccessPanelProps) {
  const router = useRouter()
  const [mode, setMode] = useState<'sign-in' | 'setup'>('sign-in')
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    const email = String(values.get('email') ?? '').trim()
    const password = String(values.get('password') ?? '')
    setPending(true)
    setError('')
    setMessage('')

    try {
      if (mode === 'setup') {
        const response = await fetch('/api/admin/setup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        })
        const result = await response.json().catch(() => ({}))
        if (!response.ok) {
          setError(result.error ?? 'Admin setup could not be started. Please try again.')
          return
        }
        setMessage(result.message ?? 'If authorized, a confirmation email will be sent.')
        return
      }

      const { error: signInError } = await createClient().auth.signInWithPassword({ email, password })
      if (signInError) {
        if (signInError.code === 'email_not_confirmed') {
          setError('Please confirm the admin email address before signing in.')
        } else if (signInError.status === 429) {
          setError('Too many sign-in attempts. Please wait before trying again.')
        } else {
          setError('Unable to sign in with these credentials.')
        }
        return
      }

      router.replace('/admin')
      router.refresh()
    } catch {
      setError(mode === 'setup' ? 'Admin setup could not be started. Please try again.' : 'Sign-in could not be completed. Please try again.')
    } finally {
      setPending(false)
    }
  }

  async function signOutUnauthorizedUser() {
    await createClient().auth.signOut()
    router.refresh()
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
        <h1 id="admin-access-title">{unauthorized ? 'Access restricted' : 'Host sign in'}</h1>
        {unauthorized ? (
          <>
            <p className="admin-access-copy">This account is not authorized to manage the wedding invitation.</p>
            <button className="admin-button admin-button-secondary" type="button" onClick={signOutUnauthorizedUser}>Sign out</button>
          </>
        ) : configurationMissing ? (
          <p className="admin-access-copy">Admin access has not been configured for this project.</p>
        ) : (
          <>
            <p className="admin-access-copy">
              {mode === 'setup' ? 'Create access for the authorized wedding administrator.' : 'Sign in to review replies and manage household invitation links.'}
            </p>
            {(authError || error) && <p className="admin-alert admin-alert-error" role="alert">{error || 'The confirmation link could not be verified. Please sign in or request a new setup email.'}</p>}
            {message && <p className="admin-alert admin-alert-success" role="status">{message}</p>}
            <form className="admin-auth-form" onSubmit={handleSubmit}>
              <label className="admin-field">
                <span>Email address</span>
                <input name="email" type="email" autoComplete="email" required maxLength={320} />
              </label>
              <label className="admin-field">
                <span>Password</span>
                <input name="password" type="password" autoComplete={mode === 'setup' ? 'new-password' : 'current-password'} required minLength={8} maxLength={128} />
              </label>
              <button className="admin-button" type="submit" disabled={pending}>
                {pending ? 'Please wait…' : mode === 'setup' ? 'Create admin access' : 'Sign in'}
                {!pending && <ArrowRight size={15} aria-hidden="true" />}
              </button>
            </form>
            <button className="admin-mode-toggle" type="button" onClick={() => { setMode(mode === 'setup' ? 'sign-in' : 'setup'); setError(''); setMessage('') }}>
              {mode === 'setup' ? 'Already set up? Sign in' : 'First time here? Set up admin access'}
            </button>
          </>
        )}
      </section>
    </main>
  )
}
