import { ScrollGraphic } from './scroll-graphic'
import { ScrollReveal } from './scroll-reveal'

// Sacred symbols and scripture stay in Amharic in every language mode.
const sacredHeading = {
  eyebrow: 'ቅዱሳን ምልክቶች',
  title: 'አክሊል፣ ቀለበትና ሕያው ቃል',
}

const sacredPhotos = [
  {
    src: '/images/sacred-crowns.jpeg',
    alt: 'Embroidered gold crowns with wedding rings and scripture slips on a wooden table',
    caption: 'የቃል ኪዳኑ አክሊላት',
    offset: false,
  },
  {
    src: '/images/sacred-rings.jpeg',
    alt: 'Two gold wedding rings resting beside printed scripture slips on a wooden table',
    caption: 'ቀለበቶችና የምንጠብቀው ቃል',
    offset: true,
  },
]

const scriptureVerses = [
  { text: 'ሚስትህ በቤትህ ውስጥ እንደ ፍሬያማ የወይን ተክል ትሆናለች፤ ልጆችህም በማዕድህ ዙሪያ እንደ የወይራ ችግኞች ይሆናሉ።', reference: 'መዝሙረ ዳዊት 128:3' },
]

export function SacredShowcase() {
  return (
    <section className="sacred-showcase" aria-labelledby="sacred-title" lang="am">
      <div className="sacred-heading">
        <p className="eyebrow">{sacredHeading.eyebrow}</p>
        <h2 id="sacred-title">{sacredHeading.title}</h2>
      </div>

      <div className="sacred-grid">
        {sacredPhotos.map((photo) => (
          <ScrollReveal key={photo.src}>
            <ScrollGraphic>
              <figure className={photo.offset ? 'sacred-card sacred-card-offset' : 'sacred-card'}>
                <div className="graphic-image">
                  <img src={photo.src} alt={photo.alt} loading="lazy" decoding="async" />
                </div>
                <figcaption>{photo.caption}</figcaption>
              </figure>
            </ScrollGraphic>
          </ScrollReveal>
        ))}
      </div>

      <div className="sacred-verses">
        {scriptureVerses.map((verse) => (
          <figure key={verse.reference} className="sacred-verse">
            <blockquote>
              <p>{verse.text}</p>
            </blockquote>
            <figcaption>{verse.reference}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}
