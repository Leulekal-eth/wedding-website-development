'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowRight, CalendarDays, Clock3, MapPin, Volume2, VolumeX } from 'lucide-react'
import { WeddingRSVPPreview } from './wedding-rsvp-preview'
import { WeddingMediaUpload } from './wedding-media-upload'
import { IncenseBackdrop } from './incense-backdrop'
import { LanguageToggle } from './language-toggle'
import { CenterpieceCard } from './centerpiece-card'
import { SacredShowcase } from './sacred-showcase'
import { RoyalIntro, hasSeenRoyalIntro, markRoyalIntroSeen } from './royal-intro'
import { type UploadWindowState } from '@/lib/wedding/constants'
import { localeFor, translate, type Language } from '@/lib/wedding/i18n'

const mezmurAudioUrl = 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/%F0%9F%94%B4_%E1%8A%A0%E1%8B%B2%E1%88%B5_%E1%8B%A8%E1%88%B0%E1%88%AD%E1%8C%8D_%E1%8B%9D%E1%88%9B%E1%88%AC_%E1%88%88%E1%8A%AD%E1%89%A5%E1%88%AD_%E1%8B%AD%E1%88%81%E1%8A%91_%E1%8B%98%E1%88%9B%E1%88%AA%E1%89%B5_%E1%88%B2%E1%88%B5%E1%89%B0%E1%88%AD_%E1%88%95%E1%8B%AD%E1%8B%88%E1%89%B5_%E1%89%B0%E1%8D%88%E1%88%AA__new_serge_Lekeber_yeunue-CzDsbNCoHqeKeFGLDZRXVyPPpryNkO.mp3'
const ceremonyStart = new Date('2027-01-10T15:00:00+03:00')
const ceremonyEnd = new Date('2027-01-11T03:00:00+03:00')
const lunchStart = new Date('2027-01-11T13:30:00+03:00')
const churchMapUrl = 'https://maps.app.goo.gl/RmWY2d865kPopd7m8'
const churchName = 'ቶታል ሰፈረ ገነት ቅድስት ሥላሴ ካቴድራል'
const addisAbabaTimeZone = 'Africa/Addis_Ababa'

function formatLocalDateTime(date: Date, timeZone: string, locale: string) {
  return new Intl.DateTimeFormat(locale, {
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
  const [introState, setIntroState] = useState<'checking' | 'playing' | 'done'>('checking')
  const enterButtonRef = useRef<HTMLButtonElement>(null)
  const [language, setLanguage] = useState<Language>('en')
  const [isMuted, setIsMuted] = useState(false)
  const [audioError, setAudioError] = useState(false)
  const [guestTimeZone, setGuestTimeZone] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement>(null)

  useEffect(() => {
    setGuestTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone)
    setIntroState(hasSeenRoyalIntro() ? 'done' : 'playing')
  }, [])

  function completeIntro() {
    markRoyalIntroSeen()
    setIntroState('done')
    requestAnimationFrame(() => enterButtonRef.current?.focus())
  }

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

  const t = (key: Parameters<typeof translate>[1], values?: Record<string, string | number>) => translate(language, key, values)
  const locale = localeFor(language)
  const displayZone = guestTimeZone ?? addisAbabaTimeZone
  const localCeremonyStart = formatLocalDateTime(ceremonyStart, displayZone, locale)
  const localCeremonyEnd = formatLocalDateTime(ceremonyEnd, displayZone, locale)
  const localLunchStart = formatLocalDateTime(lunchStart, displayZone, locale)
  const localTimeFallback = t('localPlaceholder')

  return (
    <main className="invitation-shell">
      {introState === 'playing' && <RoyalIntro onComplete={completeIntro} />}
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
            <button ref={enterButtonRef} className="enter-button" onClick={enterInvitation}>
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
        <div className="main-site" lang={language}>
          <IncenseBackdrop />
          <header className="site-header">
            <a className="wordmark" href="#top" aria-label={t('homeAria')}>
              <span className="wordmark-mark" aria-hidden="true">A<span>&amp;</span>R</span>
              <span className="wordmark-label">{t('headerTagline')}</span>
            </a>
            <nav className="site-nav" aria-label={t('sectionsAria')}>
              <a href="#celebration">{t('navCelebration')}</a>
              <a href="#details">{t('navDetails')}</a>
              <a href="#rsvp">{t('navRsvp')}</a>
            </nav>
            <div className="header-actions">
              <LanguageToggle language={language} onChange={setLanguage} />
              <button className="header-audio" type="button" aria-pressed={!isMuted} onClick={toggleAudio} aria-label={isMuted ? t('unmuteMezmur') : t('muteMezmur')}>
                {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                <span>{isMuted ? t('soundOff') : t('soundOn')}</span>
              </button>
            </div>
          </header>

          <section className="hero" id="top" aria-labelledby="hero-title">
            <div className="hero-shade" aria-hidden="true" />
            <div className="hero-copy">
              <p className="eyebrow hero-eyebrow" lang="am">{t('heroEyebrow')}</p>
              <h1 id="hero-title">
                <span>Dn Eng Atnatewos</span>
                <span className="hero-ampersand">&amp;</span>
                <span>Dr Rekik</span>
              </h1>
              <p className="hero-amharic-names" lang="am">ዲያቆን ኢንጂነር አትናቲዎስ እና ዶክተር ረቂቅ ፍቅሩ</p>
              <div className="hero-rule"><span /></div>
              <p className="hero-invitation">{t('heroInvitation')}</p>
              <a href="#details" className="hero-date-link">
                <CalendarDays size={16} strokeWidth={1.5} aria-hidden="true" />
                {t('heroDate')}
              </a>
            </div>
            <a className="scroll-cue" href="#celebration">
              <span>{t('discoverCelebration')}</span>
              <ArrowDown size={15} aria-hidden="true" />
            </a>
          </section>

          <section className="centerpiece-section" id="celebration" aria-labelledby="celebration-title">
            <div className="section-intro">
              <p className="eyebrow">{t('celebrationEyebrow')}</p>
              <h2 id="celebration-title">{t('celebrationTitle')}</h2>
              <p className="section-copy">{t('celebrationCopy')}</p>
              <span className="small-ornament" aria-hidden="true" />
            </div>
            <CenterpieceCard caption={t('centerpieceCaption')} />
          </section>

          <SacredShowcase />

          <section className="details-section" id="details" aria-labelledby="details-title">
            <div className="details-photo" role="img" aria-label="Ornate church dome illuminated by warm golden light" />
            <div className="details-panel">
              <p className="eyebrow">{t('detailsEyebrow')}</p>
              <h2 id="details-title">{t('detailsTitle')}</h2>
              <p className="details-lede">{t('detailsLede')}</p>
              <div className="event-fact">
                <CalendarDays size={18} strokeWidth={1.4} aria-hidden="true" />
                <div><span>{t('ceremonyLabel')}</span><strong>{t('ceremonyValue')}</strong></div>
              </div>
              <div className="event-fact">
                <Clock3 size={18} strokeWidth={1.4} aria-hidden="true" />
                <div><span>{t('localCeremonyLabel')}</span><strong>{guestTimeZone ? `${localCeremonyStart} – ${localCeremonyEnd}` : localTimeFallback}</strong></div>
              </div>
              <div className="event-fact">
                <CalendarDays size={18} strokeWidth={1.4} aria-hidden="true" />
                <div><span>{t('lunchLabel')}</span><strong>{t('lunchValue')}</strong></div>
              </div>
              <div className="event-fact">
                <Clock3 size={18} strokeWidth={1.4} aria-hidden="true" />
                <div><span>{t('localLunchLabel')}</span><strong>{guestTimeZone ? localLunchStart : localTimeFallback}</strong></div>
              </div>
              <div className="event-fact">
                <MapPin size={18} strokeWidth={1.4} aria-hidden="true" />
                <div><span>{t('churchLabel')}</span><a className="church-map-link" href={churchMapUrl} target="_blank" rel="noreferrer">{churchName}<span className="map-link-label">{t('openMap')}</span></a></div>
              </div>
              <p className="details-note">{t('detailsNote')}</p>
              {audioError && <p className="audio-error" role="status">{t('audioError')}</p>}
            </div>
          </section>

          <WeddingRSVPPreview language={language} />

          <section className="media-section" aria-labelledby="media-title">
            <p className="eyebrow">{t('mediaEyebrow')}</p>
            <h2 id="media-title">{t('mediaTitle')}</h2>
            <p className="media-copy">{t('mediaCopy')}</p>
            <div className="media-guidelines">
              <strong>{t('mediaGuideHeading')}</strong>
              <p>{t('mediaGuide')}</p>
            </div>
            {uploadWindowState === 'upcoming' && <p className="media-closed-note" role="status">{t('uploadsUpcoming')}</p>}
            {uploadWindowState === 'closed' && <p className="media-closed-note" role="status">{t('uploadsClosed')}</p>}
            <WeddingMediaUpload disabled={uploadWindowState !== 'open'} />
          </section>

          <footer className="site-footer">
            <span className="footer-monogram">A <span>&amp;</span> R</span>
            <p>{t('footerLine')}</p>
            <span>{t('heroDate')}</span>
          </footer>
        </div>
      )}
    </main>
  )
}
