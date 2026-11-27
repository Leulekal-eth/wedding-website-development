'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowRight, CalendarDays, Clock3, MapPin, Volume2, VolumeX } from 'lucide-react'
import { WeddingRSVPPreview } from './wedding-rsvp-preview'
import { WeddingMediaUpload } from './wedding-media-upload'
import { type UploadWindowState } from '@/lib/wedding/constants'

const mezmurAudioUrl = 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/%F0%9F%94%B4_%E1%8A%A0%E1%8B%B2%E1%88%B5_%E1%8B%A8%E1%88%B0%E1%88%AD%E1%8C%8D_%E1%8B%9D%E1%88%9B%E1%88%AC_%E1%88%88%E1%8A%AD%E1%89%A5%E1%88%AD_%E1%8B%AD%E1%88%81%E1%8A%91_%E1%8B%98%E1%88%9B%E1%88%AA%E1%89%B5_%E1%88%B2%E1%88%B5%E1%89%B0%E1%88%AD_%E1%88%95%E1%8B%AD%E1%8B%88%E1%89%B5_%E1%89%B0%E1%8D%88%E1%88%AA__new_serge_Lekeber_yeunue-CzDsbNCoHqeKeFGLDZRXVyPPpryNkO.mp3'
const ceremonyStart = new Date('2027-01-10T15:00:00+03:00')
const ceremonyEnd = new Date('2027-01-11T03:00:00+03:00')
const lunchStart = new Date('2027-01-11T13:30:00+03:00')
const churchMapUrl = 'https://maps.app.goo.gl/RmWY2d865kPopd7m8'
const churchName = 'ቶታል ሰፈረ ገነት ቅድስት ሥላሴ ካቴድራል'

function formatLocalDateTime(date: Date, timeZone: string) {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone,
    timeZoneName: 'short',
  }).format(date)
}

export function WeddingInvitation({ uploadWindowState }: { uploadWindowState: UploadWindowState }) {
  const [entered, setEntered] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [audioError, setAudioError] = useState(false)
  const [guestTimeZone, setGuestTimeZone] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement>(null)

  useEffect(() => {
    setGuestTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone)
  }, [])

  function enterInvitation() {
    setEntered(true)
    const audio = audioRef.current
    if (audio) {
      audio.muted = isMuted
      void audio.play().then(() => setAudioError(false)).catch(() => setAudioError(true))
    }
  }

  function toggleAudio() {
    const audio = audioRef.current
    const nextMuted = !isMuted
    setIsMuted(nextMuted)
    if (audio) {
      audio.muted = nextMuted
      if (!nextMuted && entered && audio.paused) {
        void audio.play().then(() => setAudioError(false)).catch(() => setAudioError(true))
      }
    }
  }

  const displayZone = guestTimeZone ?? 'Africa/Addis_Ababa'
  const localCeremonyStart = formatLocalDateTime(ceremonyStart, displayZone)
  const localCeremonyEnd = formatLocalDateTime(ceremonyEnd, displayZone)
  const localLunchStart = formatLocalDateTime(lunchStart, displayZone)

  return (
    <main className="invitation-shell">
      <audio ref={audioRef} src={mezmurAudioUrl} loop preload="none" />
      {!entered ? (
        <section className="welcome-screen" aria-labelledby="welcome-title">
          <div className="welcome-image" aria-hidden="true" />
          <div className="welcome-vignette" aria-hidden="true" />
          <div className="welcome-frame">
            <p className="eyebrow welcome-eyebrow">With gratitude to God</p>
            <span className="ornament-line" aria-hidden="true" />
            <h1 id="welcome-title" className="welcome-title">
              Wedding Invitation
            </h1>
            <span className="ornament-line ornament-line-bottom" aria-hidden="true" />
            <p className="welcome-names">
              Atnatewos Mulugeta
              <span>&amp;</span>
              Rekik Fikru
            </p>
            <p className="welcome-date">January 10–11, 2027</p>
            <button className="enter-button" onClick={enterInvitation}>
              <span>View invitation</span>
              <ArrowRight aria-hidden="true" size={16} strokeWidth={1.6} />
            </button>
          </div>
          <div className="welcome-audio">
            <button className="audio-toggle" type="button" aria-pressed={!isMuted} onClick={toggleAudio} aria-label={isMuted ? 'Unmute mezmur' : 'Mute mezmur'}>
              {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
              <span>{isMuted ? 'Sound off' : 'Sound on'}</span>
            </button>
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
            <button className="header-audio" type="button" aria-pressed={!isMuted} onClick={toggleAudio} aria-label={isMuted ? 'Unmute mezmur' : 'Mute mezmur'}>
              {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
              <span>{isMuted ? 'Sound off' : 'Sound on'}</span>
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
              <p className="hero-amharic-names" lang="am">ዲያቆን ኢንጂነር አትናቲዎስ እና ዶክተር ረቂቅ ፍቅሩ</p>
              <div className="hero-rule"><span /></div>
              <p className="hero-invitation">We would be honored to welcome you and your spouse to witness our vows and share in the joy of this sacred celebration.</p>
              <a href="#details" className="hero-date-link">
                <CalendarDays size={16} strokeWidth={1.5} aria-hidden="true" />
                January 10–11, 2027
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
              <span className="small-ornament" aria-hidden="true" />
            </div>
            <figure className="detail-image detail-image-crowns">
              <img
                src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/photo_2_2026-11-15_15-43-44-Dda67lOJDgiag8QF35TjCnMACU4Su3.jpg"
                alt="A priest blessing embroidered Orthodox wedding crowns during a ceremony"
              />
              <figcaption>A covenant blessed in faith</figcaption>
            </figure>
            <figure className="detail-image detail-image-incense">
              <img
                src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/photo_1_2026-11-15_15-43-44-TScKiXxAl6psRMkyL1ISDDji2xOdVj.jpg"
                alt="An ornate gold censer releasing incense smoke"
              />
              <figcaption>A prayer rising in incense</figcaption>
            </figure>
          </section>

          <section className="incense-film-section" aria-labelledby="incense-film-title">
            <p className="eyebrow">A moment from the liturgy</p>
            <h2 id="incense-film-title">An offering of prayer</h2>
            <p>Watch an Orthodox priest swing the censer as incense rises in prayer.</p>
            <a href="https://www.pexels.com/video/a-priest-swinging-an-incense-burner-in-a-church-10628779/" target="_blank" rel="noreferrer">
              Watch the incense offering <ArrowRight size={15} aria-hidden="true" />
            </a>
            <span>Footage by Ron Lach via Pexels</span>
          </section>

          <section className="details-section" id="details" aria-labelledby="details-title">
            <div className="details-photo" role="img" aria-label="Ornate church dome illuminated by warm golden light" />
            <div className="details-panel">
              <p className="eyebrow">Please join us</p>
              <h2 id="details-title">The wedding day</h2>
              <p className="details-lede">A day of prayer, promise, and joyful fellowship.</p>
              <div className="event-fact">
                <CalendarDays size={18} strokeWidth={1.4} aria-hidden="true" />
                <div><span>Church liturgy &amp; vows · Addis Ababa time</span><strong>Sunday, January 10 · 3:00 PM – Monday, January 11 · 3:00 AM (EAT)</strong></div>
              </div>
              <div className="event-fact">
                <Clock3 size={18} strokeWidth={1.4} aria-hidden="true" />
                <div><span>Your local ceremony time</span><strong>{guestTimeZone ? `${localCeremonyStart} – ${localCeremonyEnd}` : 'Automatically shown in your time zone'}</strong></div>
              </div>
              <div className="event-fact">
                <CalendarDays size={18} strokeWidth={1.4} aria-hidden="true" />
                <div><span>Wedding lunch &amp; celebration · Addis Ababa time</span><strong>Monday, January 11 · 1:30 PM (EAT)</strong></div>
              </div>
              <div className="event-fact">
                <Clock3 size={18} strokeWidth={1.4} aria-hidden="true" />
                <div><span>Your local lunch time</span><strong>{guestTimeZone ? localLunchStart : 'Automatically shown in your time zone'}</strong></div>
              </div>
              <div className="event-fact">
                <MapPin size={18} strokeWidth={1.4} aria-hidden="true" />
                <div><span>Church · Addis Ababa</span><a className="church-map-link" href={churchMapUrl} target="_blank" rel="noreferrer">{churchName}<span className="map-link-label">Open map</span></a></div>
              </div>
              <p className="details-note">All listed ceremony and lunch times are automatically converted to the time zone set on your device.</p>
              {audioError && <p className="audio-error" role="status">Mezmur playback could not start. Please use the sound control to try again.</p>}
            </div>
          </section>

          <WeddingRSVPPreview />

          <section className="media-section" aria-labelledby="media-title">
            <p className="eyebrow">A keepsake of the day</p>
            <h2 id="media-title">Share your memories</h2>
            <p className="media-copy">Add up to three favorite photos to the couple&apos;s private wedding collection after submitting your RSVP.</p>
            <div className="media-guidelines">
              <strong>Before submitting</strong>
              <p>Choose up to three photo files, each up to 40 MB. Accepted formats are JPG, PNG, WebP, HEIC, and HEIF. Uploads open Tuesday, January 12, 2027 at 12:00 AM and close Monday, January 18, 2027 at 11:59 PM Ethiopia time. Your uploads are private and visible only to the couple.</p>
            </div>
            {uploadWindowState === 'upcoming' && <p className="media-closed-note" role="status">Uploads open Tuesday, January 12, 2027 at midnight Ethiopia time. Submit your public RSVP before uploading.</p>}
            {uploadWindowState === 'closed' && <p className="media-closed-note" role="status">The wedding media collection closed on Monday, January 18, 2027 at 11:59 PM Ethiopia time.</p>}
            <WeddingMediaUpload disabled={uploadWindowState !== 'open'} />
          </section>

          <footer className="site-footer">
            <span className="footer-monogram">A <span>&amp;</span> R</span>
            <p>With love and gratitude</p>
            <span>January 10–11, 2027</span>
          </footer>
        </div>
      )}
    </main>
  )
}
