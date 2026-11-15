'use client'

import { useState, type FormEvent } from 'react'
import { Check, LockKeyhole } from 'lucide-react'
import { type InvitationState } from '@/lib/wedding/constants'
import { weddingCopy, type WeddingLanguage } from '@/lib/wedding/translations'

type Reply = 'accept' | 'decline' | null

export function WeddingRSVPPreview({ invitationState, language }: { invitationState: InvitationState; language: WeddingLanguage }) {
  const copy = weddingCopy[language].rsvp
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

      if (!response.ok) {
        if (response.status === 409) setLocked(true)
        setFeedback(copy.saveError)
        setFeedbackIsError(true)
        return
      }

      setLocked(true)
      setFeedback(copy.success)
    } catch {
      setFeedback(copy.saveError)
      setFeedbackIsError(true)
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="rsvp-section simple-rsvp" id="rsvp" aria-labelledby="rsvp-title" lang={language}>
      <p className="section-kicker">{copy.eyebrow}</p>
      <h2 id="rsvp-title">{copy.title}</h2>
      <p className="rsvp-intro">{copy.intro}</p>

      <form className="rsvp-form" onSubmit={submitReply}>
        <p className="form-preview-note" role="status">{copy.access[invitationState]}</p>
        <div className="form-field">
          <label htmlFor="guest-name">{copy.guestName}</label>
          <input id="guest-name" name="name" autoComplete="name" required maxLength={120} disabled={formDisabled} placeholder={copy.guestNamePlaceholder} />
        </div>

        <fieldset className="reply-options" disabled={formDisabled}>
          <legend>{copy.response}</legend>
          <label className={`reply-choice${reply === 'accept' ? ' is-selected' : ''}`}>
            <input type="radio" name="reply" value="accept" required checked={reply === 'accept'} onChange={() => setReply('accept')} />
            <span className="choice-mark" aria-hidden="true">{reply === 'accept' ? <Check size={14} /> : null}</span>
            <span><strong>{copy.accept}</strong><small>{copy.acceptHint}</small></span>
          </label>
          <label className={`reply-choice${reply === 'decline' ? ' is-selected' : ''}`}>
            <input type="radio" name="reply" value="decline" checked={reply === 'decline'} onChange={() => setReply('decline')} />
            <span className="choice-mark" aria-hidden="true">{reply === 'decline' ? <Check size={14} /> : null}</span>
            <span><strong>{copy.decline}</strong><small>{copy.declineHint}</small></span>
          </label>
        </fieldset>

        {reply === 'accept' && (
          <div className="form-field">
            <label htmlFor="guest-count">{copy.guestCount}</label>
            <select id="guest-count" name="guestCount" value={guestCount} onChange={(event) => setGuestCount(event.target.value)} disabled={formDisabled}>
              <option value="1">{copy.oneGuest}</option>
              <option value="2">{copy.twoGuests}</option>
            </select>
            <span className="field-hint">{copy.spouseHint}</span>
          </div>
        )}

        {reply === 'decline' && (
          <div className="form-field">
            <label htmlFor="decline-reason">{copy.declineReason}</label>
            <textarea id="decline-reason" name="declineReason" required disabled={formDisabled} rows={3} maxLength={1000} placeholder={copy.declinePlaceholder} />
          </div>
        )}

        <button className="rsvp-submit" type="submit" disabled={formDisabled || !reply}>
          {locked ? <><LockKeyhole size={15} /> {copy.locked}</> : pending ? copy.pending : copy.submit}
        </button>
        {feedback && <p className={feedbackIsError ? 'form-feedback form-feedback-error' : 'form-feedback'} role={feedbackIsError ? 'alert' : 'status'}>{feedback}</p>}
      </form>
    </section>
  )
}
