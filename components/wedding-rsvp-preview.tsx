'use client'

import { useState, type FormEvent } from 'react'
import { Check, LockKeyhole, Plus, X } from 'lucide-react'
import { translate, type CopyKey, type Language } from '@/lib/wedding/i18n'

type Reply = 'accept' | 'decline' | null

const toastDurationMs = 6000

export function WeddingRSVPPreview({ language }: { language: Language }) {
  const t = (key: CopyKey, values?: Record<string, string | number>) => translate(language, key, values)
  const [reply, setReply] = useState<Reply>(null)
  const [guestNames, setGuestNames] = useState([''])
  const [submissionToken, setSubmissionToken] = useState('')
  const [locked, setLocked] = useState(false)
  const [pending, setPending] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [toastVisible, setToastVisible] = useState(false)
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
      if (!response.ok) {
        setFeedback(t('replyFailed'))
        if (response.status === 409) setLocked(true)
        return
      }

      setLocked(true)
      setToastVisible(true)
      window.setTimeout(() => setToastVisible(false), toastDurationMs)
    } catch {
      setFeedback(t('replyConnection'))
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="rsvp-section" id="rsvp" aria-labelledby="rsvp-title">
      <span className="rsvp-ornament" aria-hidden="true" />
      <p className="eyebrow">{t('rsvpEyebrow')}</p>
      <h2 id="rsvp-title">{t('rsvpTitle')}</h2>
      <p className="rsvp-intro">{t('heroInvitation')}</p>

      <form className="rsvp-form" onSubmit={submitReply}>
        <p className="form-preview-note" id="rsvp-access-note" role="status">{t('rsvpAccessNote')}</p>
        {guestNames.map((name, index) => (
          <div className="form-field" key={index}>
            <label htmlFor={`guest-name-${index}`}>{t('guestLabel', { n: index + 1 })}</label>
            <div className="guest-name-row">
              <input
                id={`guest-name-${index}`}
                name={`guestName-${index}`}
                autoComplete={index === 0 ? 'name' : 'off'}
                required
                maxLength={120}
                disabled={formDisabled}
                aria-describedby="rsvp-access-note"
                placeholder={t('guestPlaceholder')}
                value={name}
                onChange={(event) => setGuestNames((current) => current.map((currentName, itemIndex) => itemIndex === index ? event.target.value : currentName))}
              />
              {guestNames.length > 1 && (
                <button
                  className="guest-name-remove"
                  type="button"
                  aria-label={t('removeGuest', { n: index + 1 })}
                  disabled={formDisabled}
                  onClick={() => setGuestNames((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        ))}
        {guestNames.length < 2 && (
          <button className="guest-name-add" type="button" disabled={formDisabled} onClick={() => setGuestNames((current) => [...current, ''])}>
            <Plus size={15} aria-hidden="true" /> {t('addGuest')}
          </button>
        )}

        <fieldset className="reply-options" disabled={formDisabled}>
          <legend>{t('yourResponse')}</legend>
          <label className={`reply-choice${reply === 'accept' ? ' is-selected' : ''}`}>
            <input type="radio" name="reply" value="accept" required checked={reply === 'accept'} onChange={() => setReply('accept')} />
            <span className="choice-mark" aria-hidden="true">{reply === 'accept' ? <Check size={14} /> : null}</span>
            <span><strong>{t('accept')}</strong><small>{t('acceptHint')}</small></span>
          </label>
          <label className={`reply-choice${reply === 'decline' ? ' is-selected' : ''}`}>
            <input type="radio" name="reply" value="decline" checked={reply === 'decline'} onChange={() => setReply('decline')} />
            <span className="choice-mark" aria-hidden="true">{reply === 'decline' ? <Check size={14} /> : null}</span>
            <span><strong>{t('decline')}</strong><small>{t('declineHint')}</small></span>
          </label>
        </fieldset>

        {reply === 'decline' && (
          <div className="form-field">
            <label htmlFor="decline-reason">{t('declineReasonLabel')}</label>
            <textarea id="decline-reason" name="declineReason" required disabled={formDisabled} rows={3} maxLength={1000} placeholder={t('declineReasonPlaceholder')} />
          </div>
        )}

        <button className="rsvp-submit" type="submit" disabled={formDisabled || !reply}>
          {locked ? <><LockKeyhole size={15} /> {t('replyLocked')}</> : pending ? t('savingReply') : t('submitReply')}
        </button>
        {feedback && <p className="form-feedback form-feedback-error" role="alert">{feedback}</p>}
      </form>

      {toastVisible && (
        <div className="reply-toast" role="status">
          <Check size={16} aria-hidden="true" />
          <span>{t('replySaved')}</span>
          <button type="button" aria-label={t('dismiss')} onClick={() => setToastVisible(false)}>
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  )
}
