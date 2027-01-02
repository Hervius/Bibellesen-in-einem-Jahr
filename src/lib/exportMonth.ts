import jsPDF from 'jspdf'
import ExcelJS from 'exceljs'

export interface ExportRow {
  dayLabel: string
  dateLabel: string
  ot: string
  nt: string
  done: boolean
}

export interface ExportOptions {
  title: string
  fileName: string
  year: number
  month: number   // 0–11
  labels: { tag: string; datum: string; ot: string; nt: string; done: string }
  rows: ExportRow[]
}

async function loadLogoDataUrl(): Promise<string | null> {
  try {
    const res = await fetch('/logo CBS.png')
    if (!res.ok) return null
    const blob = await res.blob()
    return await new Promise<string>((resolve) => {
      const reader = new FileReader()
      reader.onloadend = () => resolve(reader.result as string)
      reader.readAsDataURL(blob)
    })
  } catch {
    return null
  }
}

function getMonthName(year: number, month: number, locale = 'de-DE'): string {
  return new Date(year, month, 1).toLocaleDateString(locale, { month: 'long' })
}

// Wochentag: Montag = 0, Dienstag = 1, …, Sonntag = 6
function getMondayIndex(date: Date): number {
  const d = date.getDay() // 0 = Sonntag, 1 = Montag, …
  return d === 0 ? 6 : d - 1
}

export async function exportMonthPdf(options: ExportOptions): Promise<void> {
  const { year, month, rows } = options
  const monthName = getMonthName(year, month)
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()

  // Titel
  doc.setFont('times', 'normal')
  doc.setFontSize(26)
  doc.setTextColor(20, 20, 20)
  doc.text(`Bibleplan – ${monthName} ${year}`, 14, 18)

  // Logo oben rechts
  const logoData = await loadLogoDataUrl()
  if (logoData) {
    try {
      doc.addImage(logoData, 'PNG', pageWidth - 44, 6, 30, 30)
    } catch {
      // ignorieren
    }
  }

  // Trennlinie
  doc.setDrawColor(200, 200, 200)
  doc.line(14, 34, pageWidth - 14, 34)

  // Kalender
  const weekdays = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag']
  const colWidth = (pageWidth - 28) / 7
  const startY = 40
  const rowHeight = 24

  // Kopfzeile Wochentage
  doc.setFillColor(235, 235, 235)
  doc.rect(14, startY, pageWidth - 28, 6, 'F')
  doc.setFontSize(9)
  doc.setTextColor(60, 60, 60)
  weekdays.forEach((wd, i) => {
    doc.text(wd, 14 + i * colWidth + colWidth / 2, startY + 4, { align: 'center' })
  })

  // Tage des Monats
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const firstDay = new Date(year, month, 1)
  const firstCol = getMondayIndex(firstDay) // 0 = Montag

  // rows sind die Export-Zeilen für den Monat (dayLabel = Tag, ot/nt = Text)
  // Wir mappen Tag → row
  const rowByDay: Record<string, ExportRow> = {}
  rows.forEach(r => { rowByDay[r.dayLabel] = r })

  let y = startY + 6
  let col = firstCol

  for (let day = 1; day <= daysInMonth; day++) {
    if (col === 0 && day !== 1) {
      // neue Woche
      y += rowHeight
      if (y + rowHeight > pageHeight - 20) {
        doc.addPage()
        y = 20
      }
    }

    const x = 14 + col * colWidth
    doc.setDrawColor(210, 210, 210)
    doc.rect(x, y, colWidth, rowHeight)

    // Tag-Nummer
    doc.setFontSize(11)
    doc.setTextColor(20, 20, 20)
    doc.text(String(day), x + 2, y + 5)

    const row = rowByDay[String(day)]
    if (row) {
      // Sonntag: Ruhetag
      const d = new Date(year, month, day)
      const isSunday = d.getDay() === 0
      if (isSunday) {
        doc.setFontSize(8)
        doc.setTextColor(120, 120, 120)
        doc.text('Ruhetag', x + 2, y + 11)
      } else {
        doc.setFontSize(8)
        doc.setTextColor(180, 130, 10)
        doc.text('M:', x + 2, y + 10)
        doc.setTextColor(60, 60, 60)
        doc.text(row.ot || '', x + 6, y + 10, { maxWidth: colWidth - 8 })

        doc.setTextColor(180, 130, 10)
        doc.text('S:', x + 2, y + 15)
        doc.setTextColor(60, 60, 60)
        doc.text(row.nt || '', x + 6, y + 15, { maxWidth: colWidth - 8 })
      }
    }

    col++
    if (col === 7) col = 0
  }

  // Abkürzungen
  doc.setFontSize(8)
  doc.setTextColor(90, 90, 90)
  doc.text('Abkürzungen: M = Morgen (AT) · S = Abend (NT)', 14, pageHeight - 10)

  doc.save(`${options.fileName}.pdf`)
}

export async function exportMonthExcel(options: ExportOptions): Promise<void> {
  const { title, fileName, labels, rows } = options
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('Leseplan')

  sheet.addRow([title])
  sheet.addRow([])

  const headerRow = sheet.addRow([labels.tag, labels.datum, labels.ot, labels.nt, labels.done])
  headerRow.font = { bold: true }

  rows.forEach(r => {
    sheet.addRow([r.dayLabel, r.dateLabel, r.ot, r.nt, r.done ? '✓' : ''])
  })

  sheet.columns.forEach(col => {
    col.width = 22
  })

  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${fileName}.xlsx`
  a.click()
  URL.revokeObjectURL(url)
}