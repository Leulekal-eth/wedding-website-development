'use client'

import { useState } from 'react'
import { ArrowDown, ArrowRight, CalendarDays, MapPin, Music2, VolumeX } from 'lucide-react'

const images = {
  crowns:
    'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/photo_3_2026-11-12_14-33-23-UvAHCUBN1XE0c6epaXYTmpPBhgECvp.jpg',
  dome:
    'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/photo_1_2026-11-12_14-33-23-EBjD08MLiossItLnK55eFxDwq67v6c.jpg',
  ring:
    'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/photo_2_2026-11-12_14-33-23-JhUt39NSf1xioplFggXD0pV3aguJqY.jpg',
}

export function WeddingInvitation() {
  const [entered, setEntered] = useState(false)

  return (
    <main className="invitation-shell">
      {!entered ? (
        <section className="welcome-screen" aria-labelledby="welcome-title">
          <div className="welcome-image" aria-hidden="true" />
          <div className="welcome-vignette" aria-hidden="true" />
          <div className="welcome-frame">
            <p className="eyebrow welcome-eyebrow">In the presence of God</p>
            <span className="ornament-line" aria-hidden="true" />
            <h1 id="welcome-title" className="welcome-title">
              A sacred beginning
            </h1>
            <p className="welcome-subtitle">A celebration of faith, love &amp; family</p>
            <span className="ornament-line ornament-line-bottom" aria-hidden="true" />
            <p className="welcome-names">
              Deacon Engineer Atnatewos Mulugeta
              <span>&amp;</span>
              Doctor Rekik Fikru
            </p>
            <p className="welcome-date">Sunday, January 10, 2027</p>
            <button className="enter-button" onClick={() => setEntered(true)}>
              <span>Enter invitation</span>
              <ArrowRight aria-hidden="true" size={16} strokeWidth={1.6} />
            </button>
            <p className="welcome-footnote">You are warmly invited to share in our joy</p>
          </div>
          <div className="welcome-audio" aria-live="polite">
            <button className="audio-toggle" type="button" disabled aria-label="Mezmur audio is not available yet">
              <VolumeX size={16} />
              <span>Mezmur coming soon</span>
            </button>
            <span className="audio-note">
              <Music2 size={13} aria-hidden="true" /> Audio will be enabled when a recording is provided
            </span>
          </div>
        </section>
      ) : (
        <div className="main-site">
          <header className="site-header">
            <a className="wordmark" href="#top" aria-label="Wedding invitation home">
              <span className="wordmark-mark" aria-hidden="true">A<span>&amp;</span>R</span>
              <span className="wordmark-label">A sacred union</span>
            </a>
            <nav className="site-nav" aria-label="Invitation sections">
              <a href="#celebration">The celebration</a>
              <a href="#details">Details</a>
              <a href="#rsvp">RSVP</a>
            </nav>
            <button className="header-audio" type="button" disabled aria-label="Mezmur audio is not available yet">
              <VolumeX size={16} />
              <span>Mezmur coming soon</span>
            </button>
          </header>

          <section className="hero" id="top" aria-labelledby="hero-title">
            <div className="hero-photo" aria-hidden="true" />
            <div className="hero-shade" aria-hidden="true" />
            <div className="hero-copy">
              <p className="eyebrow hero-eyebrow">With gratitude to God</p>
              <h1 id="hero-title">
                Atnatewos
                <span className="hero-ampersand">&amp;</span>
                Rekik
              </h1>
              <p className="hero-formal-names">Deacon Engineer Atnatewos Mulugeta <span>&amp;</span> Doctor Rekik Fikru</p>
              <div className="hero-rule"><span /></div>
              <p className="hero-invitation">Together with our families, we invite you to witness and celebrate our holy matrimony.</p>
              <a href="#details" className="hero-date-link">
                <CalendarDays size={16} strokeWidth={1.5} aria-hidden="true" />
                Sunday, January 10, 2027
              </a>
            </div>
            <a className="scroll-cue" href="#celebration">
              <span>Discover the celebration</span>
              <ArrowDown size={15} aria-hidden="true" />
            </a>
          </section>

          <section className="celebration-section" id="celebration" aria-labelledby="celebration-title">
            <div className="section-intro">
              <p className="eyebrow">A day held in grace</p>
              <h2 id="celebration-title">A blessing, shared with you</h2>
              <p className="section-copy">Our joy will be made complete by the presence and prayers of those we hold dear. We look forward to gathering with you in faith, fellowship, and celebration.</p>
              <span className="small-ornament" aria-hidden="true">✦</span>
            </div>
            <figure className="detail-image detail-image-crowns">
              <div role="img" aria-label="Traditional Orthodox wedding crowns resting beside wedding rings" />
              <figcaption>A covenant blessed in faith</figcaption>
            </figure>
            <figure className="detail-image detail-image-ring">
              <div role="img" aria-label="Wedding ring on gold-embroidered ceremonial fabric" />
              <figcaption>Love, devotion, and a life together</figcaption>
            </figure>
          </section>

          <section className="details-section" id="details" aria-labelledby="details-title">
            <div className="details-photo" role="img" aria-label="Ornate church dome illuminated by warm golden light" />
            <div className="details-panel">
              <p className="eyebrow">Please join us</p>
              <h2 id="details-title">The wedding day</h2>
              <p className="details-lede">A day of prayer, promise, and joyful fellowship.</p>
              <div className="event-fact">
                <CalendarDays size={18} strokeWidth={1.4} aria-hidden="true" />
                <div><span>Date</span><strong>Sunday, January 10, 2027</strong></div>
              </div>
              <div className="event-fact">
                <span className="clock-icon" aria-hidden="true">◷</span>
                <div><span>Time</span><strong>1:30 PM · Ethiopia time (EAT)</strong></div>
              </div>
              <div className="event-fact">
                <MapPin size={18} strokeWidth={1.4} aria-hidden="true" />
                <div><span>Venue</span><strong>Location details to follow</strong></div>
              </div>
              <p className="details-note">Further ceremony and gathering details will be shared as they are confirmed.</p>
            </div>
          </section>

          <section className="rsvp-section" id="rsvp" aria-labelledby="rsvp-title">
            <span className="rsvp-ornament" aria-hidden="true">✦</span>
            <p className="eyebrow">Your presence is a blessing</p>
            <h2 id="rsvp-title">Kindly reply</h2>
            <p>We look forward to celebrating together. RSVP details will be available soon.</p>
            <span className="rsvp-preview-label">Invitation preview · replies are not being collected yet</span>
          </section>

          <section className="media-section" aria-labelledby="media-title">
            <p className="eyebrow">A keepsake of the day</p>
            <h2 id="media-title">Share your memories</h2>
            <p className="media-copy">Kindly select only your finest photographs and video recordings for the couple&apos;s wedding collection.</p>
            <div className="media-guidelines">
              <strong>Before submitting</strong>
              <p>Please ensure that each photograph or video is of the highest quality and does not exceed 40 MB. Upload instructions will be shared once the private submission experience is ready.</p>
            </div>
            <span className="media-preview-label">Photo &amp; video uploads · coming soon</span>
          </section>

          <footer className="site-footer">
            <span className="footer-monogram">A <span>&amp;</span> R</span>
            <p>With love and gratitude</p>
            <span>January 10, 2027</span>
          </footer>
        </div>
      )}
    </main>
  )
}
