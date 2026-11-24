'use client'

import { useState, type FormEvent } from 'react'
import { Check, LockKeyhole } from 'lucide-react'
import { type InvitationState } from '@/lib/wedding/constants'

type Reply = 'accept' | 'decline' | null

const invitationMessages: Record<Exclude<InvitationState, 'active' | 'used'>, string> = {
  missing: 'This RSVP is private. Open the personal household invitation link shared by the couple to unlock the name field and submit your one-time reply. If you do not have a link, please contact the couple.',
  invalid: 'This household invitation link is not valid. Please contact the couple for a fresh link.',
  revoked: 'This household invitation link has been revoked. Please contact the couple for help.',
  unavailable: 'The reply service is temporarily unavailable. Please try again later.',
}

export function WeddingRSVPPreview({ invitationState }: { invitationState: InvitationState }) {
  const [reply, setReply] = useState<Reply>(null)
  const [guestCount, setGuestCount] = useState('1')
  const [locked, setLocked] = useState(invitationState === 'used' || invitationState === 'revoked' || invitationState === 'invalid')
  const [pending, setPending] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [feedbackIsError, setFeedbackIsError] = useState(false)
  const formDisabled = locked || pending || invitationState !== 'active'

  async function submitReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (formDisabled || !reply) return

    const values = new FormData(event.currentTarget)
    const guestName = String(values.get('name') ?? '').trim()
    const declineReason = String(values.get('declineReason') ?? '').trim()
    setPending(true)
    setFeedback('')
    setFeedbackIsError(false)

    try {
      const response = await fetch('/api/rsvp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          guestName,
          reply,
          guestCount: reply === 'accept' ? Number(guestCount) : null,
          declineReason: reply === 'decline' ? declineReason : null,
        }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) {
        setFeedback(result.error ?? 'Your reply could not be saved. Please try again.')
        setFeedbackIsError(true)
        if (response.status === 409) setLocked(true)
        return
      }

      setLocked(true)
      setFeedback('Thank you. Your reply has been securely received and is now locked.')
    } catch {
      setFeedback('Your reply could not be saved. Please check your connection and try again.')
      setFeedbackIsError(true)
    } finally {
      setPending(false)
    }
  }

  const accessMessage = invitationState === 'active' || invitationState === 'used'
    ? invitationState === 'used' ? 'Your household reply has already been received and locked. Thank you.' : 'Your private household link allows one final reply. Guest names may be repeated across households.'
    : invitationMessages[invitationState]

  return (
    <section className="rsvp-section" id="rsvp" aria-labelledby="rsvp-title">
      <span className="rsvp-ornament" aria-hidden="true" />
      <p className="eyebrow">Your presence is a blessing</p>
      <h2 id="rsvp-title">Kindly reply</h2>
      <p className="rsvp-intro">We would be honored to welcome you and your spouse to witness our vows and share in the joy of this sacred celebration.</p>

      <form className="rsvp-form" onSubmit={submitReply}>
        <p className="form-preview-note" id="rsvp-access-note" role="status">{accessMessage}</p>
        <div className="form-field">
          <label htmlFor="guest-name">Full name</label>
          <input id="guest-name" name="name" autoComplete="name" required maxLength={120} disabled={formDisabled} aria-describedby="rsvp-access-note" placeholder={invitationState === 'missing' ? 'Open your private invite link to continue' : 'Enter your full name'} />
        </div>

        <fieldset className="reply-options" disabled={formDisabled}>
          <legend>Your response</legend>
          <label className={`reply-choice${reply === 'accept' ? ' is-selected' : ''}`}>
            <input type="radio" name="reply" value="accept" required checked={reply === 'accept'} onChange={() => setReply('accept')} />
            <span className="choice-mark" aria-hidden="true">{reply === 'accept' ? <Check size={14} /> : null}</span>
            <span><strong>Accept with pleasure</strong><small>We look forward to welcoming you</small></span>
          </label>
          <label className={`reply-choice${reply === 'decline' ? ' is-selected' : ''}`}>
            <input type="radio" name="reply" value="decline" checked={reply === 'decline'} onChange={() => setReply('decline')} />
            <span className="choice-mark" aria-hidden="true">{reply === 'decline' ? <Check size={14} /> : null}</span>
            <span><strong>Regretfully decline</strong><small>Please share a brief reason</small></span>
          </label>
        </fieldset>

        {reply === 'accept' && (
          <div className="form-field">
            <label htmlFor="guest-count">Number attending</label>
            <select id="guest-count" name="guestCount" value={guestCount} onChange={(event) => setGuestCount(event.target.value)} disabled={formDisabled}>
              <option value="1">1 guest</option>
              <option value="2">2 guests</option>
            </select>
            <span className="field-hint">Please include your spouse, if attending together.</span>
          </div>
        )}

        {reply === 'decline' && (
          <div className="form-field">
            <label htmlFor="decline-reason">Reason for declining</label>
            <textarea id="decline-reason" name="declineReason" required disabled={formDisabled} rows={3} maxLength={1000} placeholder="Kindly share a brief reason" />
          </div>
        )}

        <button className="rsvp-submit" type="submit" disabled={formDisabled || !reply}>
          {locked ? <><LockKeyhole size={15} /> Reply locked</> : pending ? 'Saving reply…' : 'Submit reply'}
        </button>
        {feedback && <p className={feedbackIsError ? 'form-feedback form-feedback-error' : 'form-feedback'} role={feedbackIsError ? 'alert' : 'status'}>{feedback}</p>}
      </form>
    </section>
  )
}
