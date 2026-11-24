'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowDownToLine, Check, Copy, ExternalLink, Link2, LogOut, Plus, ShieldCheck, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

type RSVPRecord = {
  id: string
  guest_name: string
  response: 'accept' | 'decline'
  guest_count: number | null
  decline_reason: string | null
  created_at: string
}

type InvitationRecord = {
  id: string
  created_at: string
  used_at: string | null
  revoked_at: string | null
  wedding_rsvps: RSVPRecord | RSVPRecord[] | null
}

type PublicSubmissionRecord = {
  id: string
  response: 'accept' | 'decline'
  decline_reason: string | null
  created_at: string
  wedding_public_rsvp_attendees: { guest_name: string }[]
}

type UploadRecord = {
  id: string
  original_name: string
  mime_type: string
  byte_size: number
  status: 'pending' | 'uploaded'
  created_at: string
}

export type AdminDashboardProps = {
  adminEmail: string
  invitations: InvitationRecord[]
  publicSubmissions: PublicSubmissionRecord[]
  uploads: UploadRecord[]
  hasLoadError: boolean
}

function firstReply(reply: InvitationRecord['wedding_rsvps']) {
  return Array.isArray(reply) ? reply[0] ?? null : reply
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Africa/Addis_Ababa',
  }).format(new Date(value))
}

function formatBytes(value: number) {
  return value < 1024 * 1024
    ? `${Math.max(1, value / 1024).toFixed(1)} KB`
    : `${(value / (1024 * 1024)).toFixed(1)} MB`
}

export function AdminDashboard({ adminEmail, invitations, publicSubmissions, uploads, hasLoadError }: AdminDashboardProps) {
  const router = useRouter()
  const [newInviteUrl, setNewInviteUrl] = useState('')
  const [copied, setCopied] = useState(false)
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const replies = invitations.map((invitation) => firstReply(invitation.wedding_rsvps)).filter((reply): reply is RSVPRecord => Boolean(reply))
  const attendingHouseholds = replies.filter((reply) => reply.response === 'accept')
  const publicAttending = publicSubmissions.filter((submission) => submission.response === 'accept')
  const totalReplies = replies.length + publicSubmissions.length
  const guestTotal = attendingHouseholds.reduce((total, reply) => total + (reply.guest_count ?? 0), 0)
    + publicAttending.reduce((total, submission) => total + submission.wedding_public_rsvp_attendees.length, 0)

  async function createInvite() {
    setPending(true)
    setError('')
    setMessage('')
    setNewInviteUrl('')
    try {
      const response = await fetch('/api/admin/invitations', { method: 'POST' })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(result.error ?? 'A household link could not be created.')
        return
      }
      setNewInviteUrl(result.url)
      setMessage('A one-use household link is ready. Copy and share it privately.')
      router.refresh()
    } catch {
      setError('A household link could not be created. Please try again.')
    } finally {
      setPending(false)
    }
  }

  async function copyInvite() {
    if (!newInviteUrl) return
    try {
      await navigator.clipboard.writeText(newInviteUrl)
      setCopied(true)
      setMessage('Household link copied.')
    } catch {
      setError('Copy was unavailable. Select and copy the link manually.')
    }
  }

  async function revokeInvite(id: string) {
    if (!window.confirm('Revoke this household invitation link? It will no longer accept an RSVP or uploads.')) return
    setPending(true)
    setError('')
    try {
      const response = await fetch(`/api/admin/invitations/${id}`, { method: 'DELETE' })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(result.error ?? 'This link could not be revoked.')
        return
      }
      setMessage('Household link revoked.')
      router.refresh()
    } catch {
      setError('This link could not be revoked. Please try again.')
    } finally {
      setPending(false)
    }
  }

  async function signOut() {
    await createClient().auth.signOut()
    router.replace('/admin')
    router.refresh()
  }

  return (
    <main className="admin-shell">
      <header className="admin-header">
        <a className="admin-brand" href="/" aria-label="Return to the wedding invitation">
          <span className="footer-monogram">A <span>&amp;</span> R</span>
          <span>Wedding administration</span>
        </a>
        <div className="admin-user">
          <span>{adminEmail}</span>
          <button className="admin-icon-button" type="button" onClick={signOut} aria-label="Sign out"><LogOut size={15} /></button>
        </div>
      </header>

      <section className="admin-page-heading">
        <p className="eyebrow">Private host dashboard</p>
        <h1>Wedding replies</h1>
        <p>Manage household invitation links, review locked responses, and collect shared memories.</p>
      </section>

      {hasLoadError && <p className="admin-alert admin-alert-error" role="alert">The dashboard data could not be loaded. Refresh the page to try again.</p>}
      {(message || error) && <p className={`admin-alert ${error ? 'admin-alert-error' : 'admin-alert-success'}`} role={error ? 'alert' : 'status'}>{error || message}</p>}

      <section className="admin-stats" aria-label="Wedding response summary">
        <article className="admin-stat"><span>Household links</span><strong>{invitations.length}</strong></article>
        <article className="admin-stat"><span>Replies received</span><strong>{totalReplies}</strong></article>
        <article className="admin-stat"><span>Accepted replies</span><strong>{attendingHouseholds.length + publicAttending.length}</strong></article>
        <article className="admin-stat"><span>Guests attending</span><strong>{guestTotal}</strong></article>
        <article className="admin-stat"><span>Memories received</span><strong>{uploads.filter((upload) => upload.status === 'uploaded').length}</strong></article>
      </section>

      <section className="admin-card" aria-labelledby="household-links-title">
        <div className="admin-card-heading">
          <div>
            <p className="eyebrow">One link per household</p>
            <h2 id="household-links-title">Invitation links</h2>
            <p>Each private link accepts one final reply. Guest names are not used to block duplicates.</p>
          </div>
          <button className="admin-button" type="button" onClick={createInvite} disabled={pending}>
            <Plus size={15} aria-hidden="true" /> {pending ? 'Please wait…' : 'Create household link'}
          </button>
        </div>

        {newInviteUrl && (
          <div className="generated-invite">
            <div className="generated-invite-copy">
              <span><ShieldCheck size={15} aria-hidden="true" /> New link · shown only now</span>
              <input aria-label="New household invitation link" readOnly value={newInviteUrl} onFocus={(event) => event.currentTarget.select()} />
            </div>
            <button className="admin-button admin-button-secondary" type="button" onClick={copyInvite}>
              {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
              {copied ? 'Copied' : 'Copy link'}
            </button>
          </div>
        )}

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Household link</th><th>Status</th><th>Created</th><th>Action</th></tr></thead>
            <tbody>
              {invitations.map((invitation) => {
                const reply = firstReply(invitation.wedding_rsvps)
                const status = invitation.revoked_at ? 'Revoked' : reply ? 'Reply locked' : 'Awaiting reply'
                return (
                  <tr key={invitation.id}>
                    <td><span className="admin-id">{invitation.id.slice(0, 8).toUpperCase()}</span>{reply && <small className="admin-subline">{reply.guest_name}</small>}</td>
                    <td><span className={`status-pill ${invitation.revoked_at ? 'status-revoked' : reply ? 'status-locked' : 'status-waiting'}`}>{status}</span></td>
                    <td>{formatDate(invitation.created_at)}</td>
                    <td>{!invitation.revoked_at && <button className="admin-text-button" type="button" disabled={pending} onClick={() => revokeInvite(invitation.id)}><X size={13} /> Revoke</button>}</td>
                  </tr>
                )
              })}
              {invitations.length === 0 && <tr><td colSpan={4} className="admin-empty">No household links have been created yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="admin-card" aria-labelledby="replies-title">
        <div className="admin-card-heading">
          <div><p className="eyebrow">Public and private replies</p><h2 id="replies-title">Guest replies</h2><p>Every attendee name is listed individually alongside their response.</p></div>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Guest name</th><th>Reply</th><th>Attendees</th><th>Reason / received</th></tr></thead>
            <tbody>
              {replies.map((reply) => (
                <tr key={reply.id}>
                  <td>{reply.guest_name}</td>
                  <td><span className={`status-pill ${reply.response === 'accept' ? 'status-locked' : 'status-revoked'}`}>{reply.response === 'accept' ? 'Accepted' : 'Declined'}</span></td>
                  <td>{reply.response === 'accept' ? reply.guest_count : '—'}</td>
                  <td>{reply.response === 'decline' ? reply.decline_reason : formatDate(reply.created_at)}</td>
                </tr>
              ))}
              {publicSubmissions.flatMap((submission) => submission.wedding_public_rsvp_attendees.map((attendee, index) => (
                <tr key={`${submission.id}-${index}`}>
                  <td>{attendee.guest_name}</td>
                  <td><span className={`status-pill ${submission.response === 'accept' ? 'status-locked' : 'status-revoked'}`}>{submission.response === 'accept' ? 'Accepted' : 'Declined'}</span></td>
                  <td>{submission.response === 'accept' ? submission.wedding_public_rsvp_attendees.length : '—'}</td>
                  <td>{submission.response === 'decline' ? submission.decline_reason : formatDate(submission.created_at)}</td>
                </tr>
              )))}
              {totalReplies === 0 && <tr><td colSpan={4} className="admin-empty">No replies have been received yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="admin-card" aria-labelledby="uploads-title">
        <div className="admin-card-heading">
          <div><p className="eyebrow">Private media collection</p><h2 id="uploads-title">Wedding memories</h2><p>Uploaded files remain private and are available only to the host dashboard.</p></div>
          <a className="admin-text-button" href="/#media-title"><ExternalLink size={14} /> Upload guidelines</a>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>File</th><th>Type</th><th>Size</th><th>Received</th><th>Download</th></tr></thead>
            <tbody>
              {uploads.filter((upload) => upload.status === 'uploaded').map((upload) => (
                <tr key={upload.id}>
                  <td>{upload.original_name}</td><td>{upload.mime_type.startsWith('video/') ? 'Video' : 'Photo'}</td><td>{formatBytes(upload.byte_size)}</td><td>{formatDate(upload.created_at)}</td>
                  <td><a className="admin-text-button" href={`/api/admin/uploads/${upload.id}/download`} target="_blank" rel="noreferrer"><ArrowDownToLine size={14} /> Download</a></td>
                </tr>
              ))}
              {uploads.filter((upload) => upload.status === 'uploaded').length === 0 && <tr><td colSpan={5} className="admin-empty">No memories have been uploaded yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <footer className="admin-footer"><Link2 size={14} aria-hidden="true" /> Household links are private. Share each link only with its intended household.</footer>
    </main>
  )
}
