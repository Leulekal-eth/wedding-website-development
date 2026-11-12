'use client'

import { useState, type FormEvent } from 'react'
import { Check, LockKeyhole } from 'lucide-react'

type Reply = 'accept' | 'decline' | null

export function WeddingRSVPPreview() {
  const [reply, setReply] = useState<Reply>(null)
  const [guestCount, setGuestCount] = useState('1')
  const [locked, setLocked] = useState(false)

  function previewSubmission(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLocked(true)
  }

  return (
    <section className="rsvp-section" id="rsvp" aria-labelledby="rsvp-title">
      <span className="rsvp-ornament" aria-hidden="true" />
      <p className="eyebrow">Your presence is a blessing</p>
      <h2 id="rsvp-title">Kindly reply</h2>
      <p className="rsvp-intro">We would be honored to welcome you and your spouse to witness our vows and share in the joy of this sacred celebration.</p>

      <form className="rsvp-form" onSubmit={previewSubmission}>
        <div className="form-field">
          <label htmlFor="guest-name">Full name</label>
          <input id="guest-name" name="name" autoComplete="name" required disabled={locked} placeholder="Enter your full name" />
        </div>

        <fieldset className="reply-options" disabled={locked}>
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
            <select id="guest-count" name="guestCount" value={guestCount} onChange={(event) => setGuestCount(event.target.value)} disabled={locked}>
              <option value="1">1 guest</option>
              <option value="2">2 guests</option>
            </select>
            <span className="field-hint">Please include your spouse, if attending together.</span>
          </div>
        )}

        {reply === 'decline' && (
          <div className="form-field">
            <label htmlFor="decline-reason">Reason for declining</label>
            <textarea id="decline-reason" name="declineReason" required disabled={locked} rows={3} placeholder="Kindly share a brief reason" />
          </div>
        )}

        <button className="rsvp-submit" type="submit" disabled={locked || !reply}>
          {locked ? <><LockKeyhole size={15} /> Reply locked</> : 'Submit reply'}
        </button>
        <p className="form-preview-note" role="status">
          {locked
            ? 'Preview only: this reply was not sent or saved. In the live invitation, replies will be final after submission.'
            : 'Design preview only — replies are not being collected or saved yet.'}
        </p>
      </form>
    </section>
  )
}
