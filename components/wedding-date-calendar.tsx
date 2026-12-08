import { localeFor, type Language } from '@/lib/wedding/i18n'

const referenceSundayUtc = Date.UTC(2024, 0, 7)
const millisecondsPerDay = 86_400_000

export function WeddingDateCalendar({
  date,
  language,
  caption,
  highlightDay,
}: {
  date: Date
  language: Language
  caption: string
  highlightDay?: number
}) {
  const locale = localeFor(language)
  const year = date.getUTCFullYear()
  const monthIndex = date.getUTCMonth()
  const eventDay = highlightDay ?? date.getUTCDate()
  const eventIsoDate = new Date(Date.UTC(year, monthIndex, eventDay)).toISOString().slice(0, 10)
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate()
  const leadingBlanks = new Date(Date.UTC(year, monthIndex, 1)).getUTCDay()
  const weekdayFormat = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' })
  const weekdayLabels = Array.from({ length: 7 }, (_, index) =>
    weekdayFormat.format(new Date(referenceSundayUtc + index * millisecondsPerDay)),
  )

  const dayCells: (number | null)[] = [
    ...Array.from({ length: leadingBlanks }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ]
  while (dayCells.length % 7 !== 0) dayCells.push(null)
  const weeks = Array.from({ length: dayCells.length / 7 }, (_, index) => dayCells.slice(index * 7, index * 7 + 7))

  return (
    <figure className="date-calendar-frame">
      <table className="date-calendar">
        <caption>{caption}</caption>
        <thead>
          <tr>
            {weekdayLabels.map((label) => (
              <th key={label} scope="col">{label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, weekIndex) => (
            <tr key={weekIndex}>
              {week.map((day, dayIndex) => (
                <td key={dayIndex}>
                  {day === eventDay ? <time className="calendar-event-day" dateTime={eventIsoDate}>{day}</time> : day}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
