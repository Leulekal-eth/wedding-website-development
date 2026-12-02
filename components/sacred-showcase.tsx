import { ScrollReveal } from './scroll-reveal'
import { translate, type Language } from '@/lib/wedding/i18n'

// Scripture stays in Amharic in every language mode.
const scriptureVerses = [
  { text: 'እንግዲህ እግዚአብሔር ያጣመረውን ሰው አይለየው።', reference: 'ማቴዎስ 19:6' },
  { text: 'ሚስትህ በቤትህ ውስጥ እንደ ፍሬያማ የወይን ተክል ትሆናለች፤ ልጆችህም በማዕድህ ዙሪያ እንደ የወይራ ችግኞች ይሆናሉ።', reference: 'መዝሙረ ዳዊት 128:3' },
]

export function SacredShowcase({ language }: { language: Language }) {
  const t = (key: Parameters<typeof translate>[1]) => translate(language, key)

  return (
    <section className="sacred-showcase" aria-labelledby="sacred-title">
      <div className="sacred-heading">
        <p className="eyebrow">{t('sacredEyebrow')}</p>
        <h2 id="sacred-title">{t('sacredTitle')}</h2>
      </div>

      <div className="sacred-grid">
        <ScrollReveal>
          <figure className="sacred-card">
            <img
              src="/images/sacred-crowns.jpeg"
              alt="Embroidered gold crowns with wedding rings and scripture slips on a wooden table"
              loading="lazy"
              decoding="async"
            />
            <figcaption>{t('sacredCaption1')}</figcaption>
          </figure>
        </ScrollReveal>
        <ScrollReveal>
          <figure className="sacred-card sacred-card-offset">
            <img
              src="/images/sacred-rings.jpeg"
              alt="Two gold wedding rings resting beside printed scripture slips on a wooden table"
              loading="lazy"
              decoding="async"
            />
            <figcaption>{t('sacredCaption2')}</figcaption>
          </figure>
        </ScrollReveal>
      </div>

      <div className="sacred-verses">
        {scriptureVerses.map((verse) => (
          <figure key={verse.reference} className="sacred-verse">
            <blockquote lang="am">
              <p>{verse.text}</p>
            </blockquote>
            <figcaption lang="am">{verse.reference}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}
