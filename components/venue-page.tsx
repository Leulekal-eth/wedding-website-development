'use client'

import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowUpRight, MapPin } from 'lucide-react'
import { IncenseBackdrop } from './incense-backdrop'
import { LanguageToggle } from './language-toggle'
import { churchMapEmbedUrl, churchMapUrl, churchName } from '@/lib/wedding/venue'
import { languageFromSearch, translate, type CopyKey, type Language } from '@/lib/wedding/i18n'

export function VenuePage() {
  const [language, setLanguage] = useState<Language>('en')
  const t = (key: CopyKey) => translate(language, key)

  useEffect(() => {
    const requestedLanguage = languageFromSearch(window.location.search)
    if (requestedLanguage) setLanguage(requestedLanguage)
  }, [])

  return (
    <main className="main-site venue-page" lang={language}>
      <IncenseBackdrop />
      <header className="site-header">
        <a className="wordmark" href={`/?lang=${language}`} aria-label={t('homeAria')}>
          <span className="wordmark-mark" aria-hidden="true">A<span>&amp;</span>R</span>
          <span className="wordmark-label">{t('headerTagline')}</span>
        </a>
        <div className="header-actions">
          <LanguageToggle language={language} onChange={setLanguage} />
        </div>
      </header>

      <section className="venue-section" aria-labelledby="venue-title">
        <p className="eyebrow">{t('venueEyebrow')}</p>
        <h1 id="venue-title">{t('venueTitle')}</h1>
        <p className="venue-copy">{t('venueCopy')}</p>

        <div className="venue-card">
          <p className="venue-label">
            <MapPin size={16} strokeWidth={1.5} aria-hidden="true" />
            <span>{t('churchLabel')}</span>
          </p>
          <p className="venue-name" lang="am">{churchName}</p>
          <div className="venue-map-frame">
            <iframe
              src={churchMapEmbedUrl}
              title={t('venueMapTitle')}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
          <a className="venue-map-button" href={churchMapUrl} target="_blank" rel="noreferrer">
            {t('openMap')}
            <ArrowUpRight size={18} strokeWidth={1.6} aria-hidden="true" />
          </a>
        </div>

        <a className="venue-back-link" href={`/?lang=${language}`}>
          <ArrowLeft size={15} strokeWidth={1.5} aria-hidden="true" />
          {t('backToInvitation')}
        </a>
      </section>
    </main>
  )
}
