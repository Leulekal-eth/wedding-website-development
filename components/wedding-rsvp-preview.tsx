'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Check, LockKeyhole, Plus, X } from 'lucide-react'
import { translate, type CopyKey, type Language } from '@/lib/wedding/i18n'

type Reply = 'accept' | 'decline' | null

type SavedSubmission = { id: string; response: 'accept' | 'decline' | null; createdAt: string | null }

type RsvpApiResponse = {
  ok?: boolean
  code?: string
  error?: string
  submission?: SavedSubmission | null
}

const toastDurationMs = 6000
const endpoint = '/api/rsvp/public'

/** Reads the body as text first so an HTML error page never crashes JSON parsing, and logs it on failure. */
async function readApiResponse(response: Response, label: string): Promise<RsvpApiResponse | null> {
  const raw = await response.text().catch(() => '')
  let parsed: RsvpApiResponse | null = null
  try {
    parsed = raw ? JSON.parse(raw) as RsvpApiResponse : null
  } catch {
    parsed = null
  }
  if (!response.ok || !parsed?.ok) {
    console.error(`[rsvp] ${label} failed: HTTP ${response.status} ${response.statusText}`, { code: parsed?.code, body: raw.slice(0, 1000) })
  }
  return parsed
}

function messageKeyFor(status: number, code: string | undefined): CopyKey {
  if (code === 'already_replied' || status === 409) return 'replyAlreadyReceived'
  if (code === 'invalid_input' || code === 'invalid_token' || status === 400) return 'replyInvalid'
  if (code === 'busy' || status === 503) return 'replyBusy'
  return 'replyFailed'
}

export function WeddingRSVPPreview({ language }: { language: Language }) {
  const t = (key: CopyKey, values?: Record<string, string | number>) => translate(language, key, values)
  const [reply, setReply] = useState<Reply>(null)
  const [guestNames, setGuestNames] = useState([''])
  const [submissionToken, setSubmissionToken] = useState('')
  const [locked, setLocked] = useState(false)
  const [pending, setPending] = useState(false)
  const [feedbackKey, setFeedbackKey] = useState<CopyKey | null>(null)
  const [toastVisible, setToastVisible] = useState(false)
  const formDisabled = locked || pending

  const applySavedSubmission = useCallback((submission: SavedSubmission) => {
    setLocked(true)
    if (submission.response) setReply(submission.response)
  }, [])

  /** Pulls the reply recorded in the Sheet for this browser so the UI always mirrors the source of truth. */
  const syncFromServer = useCallback(async (): Promise<SavedSubmission | null | undefined> => {
    try {
      const response = await fetch(endpoint, { method: 'GET', cache: 'no-store', credentials: 'same-origin' })
      const result = await readApiResponse(response, 'status sync')
      if (!response.ok || !result?.ok) return undefined
      if (result.submission) applySavedSubmission(result.submission)
      return result.submission ?? null
    } catch (error) {
      console.error('[rsvp] status sync network error:', error)
      return undefined
    }
  }, [applySavedSubmission])

  useEffect(() => {
    void syncFromServer()
  }, [syncFromServer])

  async function submitReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (formDisabled || !reply) return

    const values = new FormData(event.currentTarget)
    const names = guestNames.map((_, index) => String(values.get(`guestName-${index}`) ?? '').trim())
    const declineReason = String(values.get('declineReason') ?? '').trim()
    // Reused across retries so a retried request after a lost response is recognized as the same reply.
    const requestToken = submissionToken || btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
    setSubmissionToken(requestToken)
    setPending(true)
    setFeedbackKey(null)

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        cache: 'no-store',
        body: JSON.stringify({
          guestNames: names,
          reply,
          declineReason: reply === 'decline' ? declineReason : null,
          submissionToken: requestToken,
        }),
      })
      const result = await readApiResponse(response, 'submit')

      if (!response.ok || !result?.ok) {
        const key = messageKeyFor(response.status, result?.code)
        setFeedbackKey(key)
        if (key === 'replyAlreadyReceived') {
          if (result?.submission) applySavedSubmission(result.submission)
          else setLocked(true)
        }
        return
      }

      // Confirm against the Sheet; fall back to the record the write returned if the re-read fails.
      const confirmed = await syncFromServer()
      if (confirmed === null) console.warn('[rsvp] save succeeded but the status re-read found no record yet', result.submission)
      const saved = confirmed ?? result.submission
      if (saved) applySavedSubmission(saved)
      else setLocked(true)

      setToastVisible(true)
      window.setTimeout(() => setToastVisible(false), toastDurationMs)
    } catch (error) {
      console.error('[rsvp] submit network error:', error)
      setFeedbackKey('replyConnection')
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
        {feedbackKey && <p className="form-feedback form-feedback-error" role="alert">{t(feedbackKey)}</p>}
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
