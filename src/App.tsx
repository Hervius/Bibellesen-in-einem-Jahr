import readingPlan from './data/readingPlan.json'

function App() {
  const currentLanguage: 'de' | 'fr' | 'en' = 'de'
  const year = 2027 // Hier kannst du das Jahr später dynamisch machen

  // Diese Funktion berechnet das Datum für einen bestimmten Tag im Jahr
  const getDateForDay = (dayOfYear: number) => {
    const date = new Date(year, 0, dayOfYear) // 0 = Januar
    const weekday = date.toLocaleDateString('de-DE', { weekday: 'short' })
    const dayMonth = date.toLocaleDateString('de-DE', { day: '2-digit', month: 'short' })
    return `${weekday}, ${dayMonth}`
  }

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif' }}>
      <h1 style={{ textAlign: 'center' }}>Bibelleseplan {year}</h1>
      
      <table border={1} cellPadding={8} style={{ borderCollapse: 'collapse', width: '100%', textAlign: 'left' }}>
        <thead style={{ backgroundColor: '#f0f0f0' }}>
          <tr>
            <th style={{ width: '50px', textAlign: 'center' }}>Tag</th>
            <th>Datum</th>
            <th>Altes Testament</th>
            <th>Neues Testament</th>
          </tr>
        </thead>
        <tbody>
          {readingPlan.map((item) => (
            <tr key={item.day}>
              <td style={{ textAlign: 'center' }}>{item.day}</td>
              <td style={{ whiteSpace: 'nowrap' }}>{getDateForDay(item.day)}</td>
              <td>{item.ot ? item.ot[currentLanguage] : '—'}</td>
              <td>{item.nt ? item.nt[currentLanguage] : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default App