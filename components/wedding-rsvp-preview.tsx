'use client'

import { useState, type FormEvent } from 'react'
import { Check, LockKeyhole, Plus, X } from 'lucide-react'

type Reply = 'accept' | 'decline' | null

export function WeddingRSVPPreview() {
  const [reply, setReply] = useState<Reply>(null)
  const [guestNames, setGuestNames] = useState([''])
  const [submissionToken, setSubmissionToken] = useState('')
  const [locked, setLocked] = useState(false)
  const [pending, setPending] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [feedbackIsError, setFeedbackIsError] = useState(false)
  const formDisabled = locked || pending

  async function submitReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (formDisabled || !reply) return

    const values = new FormData(event.currentTarget)
    const names = guestNames.map((_, index) => String(values.get(`guestName-${index}`) ?? '').trim())
    const declineReason = String(values.get('declineReason') ?? '').trim()
    const requestToken = submissionToken || btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
    setSubmissionToken(requestToken)
    setPending(true)
    setFeedback('')
    setFeedbackIsError(false)

    try {
      const response = await fetch('/api/rsvp/public', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          guestNames: names,
          reply,
          declineReason: reply === 'decline' ? declineReason : null,
          submissionToken: requestToken,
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
      setFeedback('Thank you. Your reply has been securely received and is now locked. You can now share memories below.')
    } catch {
      setFeedback('Your reply could not be saved. Please check your connection and try again.')
      setFeedbackIsError(true)
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="rsvp-section" id="rsvp" aria-labelledby="rsvp-title">
      <span className="rsvp-ornament" aria-hidden="true" />
      <p className="eyebrow">Your presence is a blessing</p>
      <h2 id="rsvp-title">Kindly reply</h2>
      <p className="rsvp-intro">We would be honored to welcome you and your spouse to witness our vows and share in the joy of this sacred celebration.</p>

      <form className="rsvp-form" onSubmit={submitReply}>
        <p className="form-preview-note" id="rsvp-access-note" role="status">Your reply is public and may be submitted once from this browser. Enter each attendee&apos;s full name separately.</p>
        {guestNames.map((name, index) => (
          <div className="form-field" key={index}>
            <label htmlFor={`guest-name-${index}`}>Guest {index + 1} full name</label>
            <div className="guest-name-row">
              <input id={`guest-name-${index}`} name={`guestName-${index}`} autoComplete={index === 0 ? 'name' : 'off'} required maxLength={120} disabled={formDisabled} aria-describedby="rsvp-access-note" placeholder="Enter full name" value={name} onChange={(event) => setGuestNames((current) => current.map((currentName, itemIndex) => itemIndex === index ? event.target.value : currentName))} />
              {guestNames.length > 1 && (
                <button className="guest-name-remove" type="button" aria-label={`Remove guest ${index + 1}`} disabled={formDisabled} onClick={() => setGuestNames((current) => current.filter((_, itemIndex) => itemIndex !== index))}>
                  <X size={16} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        ))}
        {guestNames.length < 2 && (
          <button className="guest-name-add" type="button" disabled={formDisabled} onClick={() => setGuestNames((current) => [...current, ''])}>
            <Plus size={15} aria-hidden="true" /> Add another guest name
          </button>
        )}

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
