import { psalmThree, weddingCopy, type WeddingLanguage } from '@/lib/wedding/translations'

export function PsalmThree({ language }: { language: WeddingLanguage }) {
  const psalm = psalmThree[language]
  const copy = weddingCopy[language]

  return (
    <section className="psalm-card" aria-labelledby="psalm-title" lang={language}>
      <h2 id="psalm-title">{copy.psalmTitle}</h2>
      <p className="psalm-context">{psalm.context}</p>
      <ol className="psalm-verses">
        {psalm.verses.map((verse) => (
          <li key={verse.number}>
            <span className="psalm-verse-number" aria-hidden="true">{verse.number}</span>
            <p>{verse.text}</p>
          </li>
        ))}
      </ol>
      <p className="psalm-source">{psalm.source}</p>
    </section>
  )
}
