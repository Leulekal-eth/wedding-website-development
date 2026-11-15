'use client'

import { useState } from 'react'
import { WeddingMediaUpload } from './wedding-media-upload'
import { WeddingRSVPPreview } from './wedding-rsvp-preview'
import { PsalmThree } from './psalm-three'
import { type InvitationState, type UploadWindowState } from '@/lib/wedding/constants'
import { weddingCopy, type WeddingLanguage } from '@/lib/wedding/translations'

const churchMapUrl = 'https://maps.app.goo.gl/RmWY2d865kPopd7m8'

export function WeddingInvitation({ invitationState, uploadWindowState }: { invitationState: InvitationState; uploadWindowState: UploadWindowState }) {
  const [language, setLanguage] = useState<WeddingLanguage>('en')
  const copy = weddingCopy[language]
  const canUpload = invitationState === 'active' || invitationState === 'used'

  return (
    <main className="invitation-page" lang={language}>
      <div className="invitation-wrap">
        <header className="invitation-header">
          <p className="invitation-brand">{copy.pageTitle}</p>
          <div className="language-switch" role="group" aria-label={copy.languageLabel}>
            <button type="button" aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>English</button>
            <button type="button" lang="am" aria-pressed={language === 'am'} onClick={() => setLanguage('am')}>አማርኛ</button>
          </div>
        </header>

        <section className="invitation-hero" aria-labelledby="couple-names">
          <p className="section-kicker">{copy.eyebrow}</p>
          <h1 id="couple-names" className="couple-names">
            <span>{copy.nameOne}</span>
            <span className="couple-conjunction">{copy.conjunction}</span>
            <span>{copy.nameTwo}</span>
          </h1>
          <p className="invitation-welcome">{copy.welcome}</p>
          <nav className="invitation-links" aria-label={copy.pageTitle}>
            <a className="invitation-link invitation-link-primary" href="#rsvp">{copy.replyLink}</a>
            <a className="invitation-link" href="#location">{copy.locationLink}</a>
          </nav>
        </section>

        <PsalmThree language={language} />

        <section className="location-card" id="location" aria-labelledby="location-title">
          <div>
            <p className="section-kicker">{copy.locationTitle}</p>
            <h2 id="location-title" lang={language}>{copy.churchName}</h2>
          </div>
          <a className="map-link" href={churchMapUrl} target="_blank" rel="noreferrer">{copy.mapLink}</a>
        </section>

        <WeddingRSVPPreview invitationState={invitationState} language={language} />

        <section className="media-card" id="media" aria-labelledby="media-title">
          <p className="section-kicker">{copy.media.title}</p>
          <h2 id="media-title">{copy.media.title}</h2>
          <p className="media-description">{copy.media.intro}</p>
          <p className="media-guideline">{copy.media.guidelines}</p>
          {canUpload ? (
            uploadWindowState === 'open' ? <WeddingMediaUpload language={language} /> : (
              <p className="media-status" role="status">{uploadWindowState === 'upcoming' ? copy.media.upcoming : copy.media.closed}</p>
            )
          ) : (
            <p className="media-status">{copy.media.privateLink}</p>
          )}
        </section>

        <footer className="invitation-footer">{copy.footer}</footer>
      </div>
    </main>
  )
}
