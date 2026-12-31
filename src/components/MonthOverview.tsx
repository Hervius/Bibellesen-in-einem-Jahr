import { useMemo } from 'react'

interface MonthOverviewProps {
  year: number
  rows: { day: number; date: Date; isSunday: boolean }[]
  doneDays: Set<number>
  lang: 'de' | 'fr' | 'en'
  onSelectMonth: (month: number) => void
}

export function MonthOverview({ year, rows, doneDays, lang, onSelectMonth }: MonthOverviewProps) {
  const locale = lang === 'fr' ? 'fr-FR' : lang === 'en' ? 'en-US' : 'de-DE'

  const months = useMemo(() => {
    return Array.from({ length: 12 }, (_, m) => {
      const monthRows = rows.filter(r => r.date.getMonth() === m && !r.isSunday)
      const totalReadingDays = monthRows.length
      const doneInMonth = monthRows.filter(r => doneDays.has(r.day)).length
      const percent = totalReadingDays > 0 ? Math.round((doneInMonth / totalReadingDays) * 100) : 0
      const name = new Date(year, m, 1).toLocaleDateString(locale, { month: 'long' })
      return { month: m, name, totalReadingDays, doneInMonth, percent }
    })
  }, [rows, doneDays, year, locale])

  return (
    <div className="card" style={{ marginTop: 16 }}>
      <h3 style={{ marginTop: 0 }}>
        {lang === 'de' ? 'Monatsübersicht' : lang === 'fr' ? 'Vue mensuelle' : 'Monthly Overview'}
      </h3>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
          gap: 12,
        }}
      >
        {months.map(m => (
          <button
            key={m.month}
            onClick={() => onSelectMonth(m.month)}
            style={{
              padding: 12,
              borderRadius: 10,
              border: '1px solid var(--border)',
              background: m.percent === 100 ? 'rgba(184, 134, 11, 0.10)' : 'var(--card-bg)',
              cursor: 'pointer',
              textAlign: 'left',
              transition: 'border-color 0.2s ease, background 0.2s ease',
              color: 'var(--text)',
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--primary)'
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border)'
            }}
          >
            <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 6, fontFamily: 'Lora, Georgia, serif' }}>
              {m.name}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>
              {m.doneInMonth} / {m.totalReadingDays} {lang === 'de' ? 'Tage' : lang === 'fr' ? 'jours' : 'days'}
            </div>
            <div style={{ height: 5, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
              <div
                style={{
                  width: `${m.percent}%`,
                  height: '100%',
                  background: 'var(--primary)',
                  borderRadius: 3,
                  transition: 'width 0.3s ease',
                }}
              />
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}