import readingPlan from '../data/readingPlan.json'

export type Lang = 'de' | 'fr' | 'en'
export type Texts = Record<Lang, string>

export type PlanEntry = {
  day: number
  ot: Texts
  nt: Texts | null
}

export type Row = {
  date: Date
  isSunday: boolean
  readingDay: number | null
  ot: Texts | null
  nt: Texts | null
  isReserve: boolean
}

export const plan = readingPlan as PlanEntry[]
export const PLAN_LENGTH = plan.length

// Der Plan beginnt ab 2026 und zeigt 10 Jahre zur Auswahl an
export const START_YEAR = 2026
export const YEARS_SHOWN = 10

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
export function buildRows(year: number): Row[] {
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

export const isSameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
