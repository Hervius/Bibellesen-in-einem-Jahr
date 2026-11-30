import { useMemo, useState } from 'react'
import readingPlan from './data/readingPlan.json'

type Lang = 'de' | 'fr' | 'en'
type Texts = Record<Lang, string>

type PlanEntry = {
  day: number
  ot: Texts
  nt: Texts | null
}

type Row = {
  date: Date
  isSunday: boolean
  readingDay: number | null
  ot: Texts | null
  nt: Texts | null
  isReserve: boolean
}

const plan = readingPlan as PlanEntry[]

// Der Plan beginnt ab 2026 und zeigt 10 Jahre zur Auswahl an
const START_YEAR = 2026
const YEARS_SHOWN = 10

const LANGS: Lang[] = ['de', 'fr', 'en']

// Mehrere Plan-Einträge zu einem Tag zusammenfassen
function mergeEntries(entries: PlanEntry[]): { ot: Texts; nt: Texts | null } {
  const ot = {} as Texts
  const nt = {} as Texts
  let hasNt = false
  for (const l of LANGS) {
    ot[l] = entries.map((e) => e.ot[l]).join(' · ')
    const ntParts = entries.filter((e) => e.nt).map((e) => (e.nt as Texts)[l])
    if (ntParts.length > 0) hasNt = true
    nt[l] = ntParts.join(' · ')
  }
  return { ot, nt: hasNt ? nt : null }
}

// Alle Tage eines Jahres erzeugen: Sonntag = Ruhetag, Montag-Samstag = Leseplan
function buildRows(year: number): Row[] {
  const rows: Row[] = []
  const readingRows: Row[] = []

  for (let d = new Date(year, 0, 1); d.getFullYear() === year; d = new Date(year, d.getMonth(), d.getDate() + 1)) {
    const isSunday = d.getDay() === 0
    const row: Row = { date: d, isSunday, readingDay: null, ot: null, nt: null, isReserve: false }
    rows.push(row)
    if (!isSunday) readingRows.push(row)
  }

  const total = readingRows.length // 312, 313 oder 314 Lesetage je nach Jahr

  readingRows.forEach((row, i) => {
    row.readingDay = i + 1

    if (total < plan.length && i === total - 1) {
      // Zu wenig Lesetage: die letzten Plan-Tage werden am letzten Lesetag zusammengelegt
      const merged = mergeEntries(plan.slice(i))
      row.ot = merged.ot
      row.nt = merged.nt
    } else if (i < plan.length) {
      row.ot = plan[i].ot
      row.nt = plan[i].nt
    } else {
      // Zu viele Lesetage: Reservetag
      row.isReserve = true
    }
  })

  return rows
}

const isSameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

function App() {
  const [lang, setLang] = useState<Lang>('de')

  // Das echte aktuelle Jahr, aber nicht vor 2026 und nicht nach dem letzten Auswahljahr
  const currentYear = new Date().getFullYear()
  const lastYear = START_YEAR + YEARS_SHOWN - 1
  const [year, setYear] = useState(Math.min(Math.max(currentYear, START_YEAR), lastYear))

  const today = new Date()
  const rows = useMemo(() => buildRows(year), [year])
  const readingDaysInYear = rows.filter((r) => !r.isSunday).length
  const planLength = plan.length

  // Datum formatieren
  const getDateLabel = (date: Date) => {
    const locale = lang === 'fr' ? 'fr-FR' : lang === 'en' ? 'en-US' : 'de-DE'
    const weekday = date.toLocaleDateString(locale, { weekday: 'short' })
    const dayMonth = date.toLocaleDateString(locale, { day: '2-digit', month: 'short' })
    return `${weekday}, ${dayMonth}`
  }

  // Übersetzungen
  const translations = {
    de: {
      tag: 'Tag', datum: 'Datum', ot: 'Altes Testament', nt: 'Neues Testament',
      title: 'Bibelleseplan', today: 'Heute', yearSelect: 'Jahr:',
      rest: 'Ruhetag (Sonntag)', reserve: 'Reservetag – freie Wiederholung',
      hint: 'Gelesen wird von Montag bis Samstag, der Sonntag ist Ruhetag.',
      fewer: (n: number) => `In diesem Jahr gibt es ${n} Lesetag weniger. Die letzten Plan-Tage sind am letzten Lesetag zusammengefasst.`,
      more: (n: number) => `In diesem Jahr gibt es ${n} Lesetag mehr. Der letzte Lesetag ist ein Reservetag.`
    },
    fr: {
      tag: 'Jour', datum: 'Date', ot: 'Ancien Testament', nt: 'Nouveau Testament',
      title: 'Plan de lecture', today: "Aujourd'hui", yearSelect: 'Année:',
      rest: 'Jour de repos (dimanche)', reserve: 'Jour de réserve – relecture libre',
      hint: 'On lit du lundi au samedi, le dimanche est un jour de repos.',
      fewer: (n: number) => `Cette année, il y a ${n} jour de lecture en moins. Les derniers jours du plan sont regroupés le dernier jour de lecture.`,
      more: (n: number) => `Cette année, il y a ${n} jour de lecture en plus. Le dernier jour de lecture est un jour de réserve.`
    },
    en: {
      tag: 'Day', datum: 'Date', ot: 'Old Testament', nt: 'New Testament',
      title: 'Reading Plan', today: 'Today', yearSelect: 'Year:',
      rest: 'Rest day (Sunday)', reserve: 'Reserve day – free review',
      hint: 'Read from Monday to Saturday, Sunday is a rest day.',
      fewer: (n: number) => `This year has ${n} reading day fewer. The last days of the plan are combined on the final reading day.`,
      more: (n: number) => `This year has ${n} reading day more. The final reading day is a reserve day.`
    }
  }

  const t = translations[lang]

  let yearNote = ''
  if (readingDaysInYear < planLength) yearNote = t.fewer(planLength - readingDaysInYear)
  if (readingDaysInYear > planLength) yearNote = t.more(readingDaysInYear - planLength)

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif', maxWidth: '900px', margin: '0 auto', display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '10px' }}>
        <h1 style={{ margin: 0 }}>{t.title} {year}</h1>

        <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
          {/* Jahres-Auswahl */}
          <div>
            <label style={{ marginRight: '5px', fontWeight: 'bold' }}>{t.yearSelect}</label>
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              style={{ padding: '5px', fontSize: '16px', borderRadius: '4px', border: '1px solid #ccc' }}
            >
              {Array.from({ length: YEARS_SHOWN }, (_, i) => START_YEAR + i).map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>

          {/* Sprachauswahl */}
          <div style={{ display: 'flex', gap: '5px' }}>
            <button onClick={() => setLang('de')} style={{ padding: '5px 10px', fontWeight: lang === 'de' ? 'bold' : 'normal', cursor: 'pointer' }}>🇩🇪 DE</button>
            <button onClick={() => setLang('fr')} style={{ padding: '5px 10px', fontWeight: lang === 'fr' ? 'bold' : 'normal', cursor: 'pointer' }}>🇫🇷 FR</button>
            <button onClick={() => setLang('en')} style={{ padding: '5px 10px', fontWeight: lang === 'en' ? 'bold' : 'normal', cursor: 'pointer' }}>🇬🇧 EN</button>
          </div>
        </div>
      </div>

      {/* Hinweise */}
      <p style={{ margin: '0 0 5px 0', color: '#555', fontSize: '14px' }}>{t.hint}</p>
      {yearNote && <p style={{ margin: '0 0 15px 0', color: '#8a5a00', fontSize: '13px' }}>{yearNote}</p>}

      {/* Tabelle */}
      <div style={{ flex: 1, marginTop: '10px' }}>
        <table border={1} cellPadding={8} style={{ borderCollapse: 'collapse', width: '100%', textAlign: 'left' }}>
          <thead style={{ backgroundColor: '#f0f0f0' }}>
            <tr>
              <th style={{ width: '60px', textAlign: 'center' }}>{t.tag}</th>
              <th style={{ width: '120px' }}>{t.datum}</th>
              <th>{t.ot}</th>
              <th>{t.nt}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const isToday = isSameDay(row.date, today)
              const key = row.date.getTime()

              const todayBadge = isToday && (
                <span style={{ marginLeft: '5px', fontSize: '10px', backgroundColor: '#ff9800', color: 'white', padding: '2px 5px', borderRadius: '10px' }}>
                  {t.today}
                </span>
              )

              // Sonntag = Ruhetag
              if (row.isSunday) {
                return (
                  <tr key={key} style={{ backgroundColor: isToday ? '#fff9c4' : '#f5f5f5', color: '#888', fontStyle: 'italic' }}>
                    <td style={{ textAlign: 'center' }}>{todayBadge}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{getDateLabel(row.date)}</td>
                    <td colSpan={2}>{t.rest}</td>
                  </tr>
                )
              }

              // Reservetag (nur in Jahren mit mehr Lesetagen als der Plan)
              if (row.isReserve) {
                return (
                  <tr key={key} style={{ backgroundColor: isToday ? '#fff9c4' : 'transparent', fontWeight: isToday ? 'bold' : 'normal' }}>
                    <td style={{ textAlign: 'center' }}>{row.readingDay}{todayBadge}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{getDateLabel(row.date)}</td>
                    <td colSpan={2}>{t.reserve}</td>
                  </tr>
                )
              }

              return (
                <tr
                  key={key}
                  style={{
                    backgroundColor: isToday ? '#fff9c4' : 'transparent',
                    fontWeight: isToday ? 'bold' : 'normal'
                  }}
                >
                  <td style={{ textAlign: 'center' }}>
                    {row.readingDay}
                    {todayBadge}
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>{getDateLabel(row.date)}</td>
                  <td>{row.ot ? row.ot[lang] : '—'}</td>
                  <td>{row.nt ? row.nt[lang] : '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Footer / Copyright */}
      <div style={{ marginTop: '30px', paddingTop: '15px', borderTop: '1px solid #ccc', textAlign: 'center', color: '#666', fontSize: '14px' }}>
        © {currentYear}{' '}
        <a
          href="https://www.linkedin.com/in/herv%C3%A9-roland-mpoka-mayo/"
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: '#0A66C2', textDecoration: 'none', cursor: 'pointer' }}
        >
          MMpoka
        </a>
      </div>
    </div>
  )
}

export default App