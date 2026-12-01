import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import 'jspdf-autotable'
import ExcelJS from 'exceljs'

// Typ für eine Zeile, die exportiert werden soll
export interface ExportRow {
  dayLabel: string
  dateLabel: string
  ot: string
  nt: string
  done: boolean
}

// Typ für die gesamten Export-Optionen
export interface ExportOptions {
  title: string
  fileName: string
  labels: {
    tag: string
    datum: string
    ot: string
    nt: string
    done: string
  }
  rows: ExportRow[]
}

// --- PDF-Export ---
export async function exportMonthPdf(options: ExportOptions) {
  const doc = new jsPDF()

  // Titel
  doc.setFontSize(16)
  doc.text(options.title, 14, 20)

  // Tabellendaten vorbereiten
  const head = [[options.labels.tag, options.labels.datum, options.labels.ot, options.labels.nt, options.labels.done]]
  const body = options.rows.map((row) => [
    row.dayLabel,
    row.dateLabel,
    row.ot,
    row.nt,
    row.done ? '✓' : ''
  ])

  // In src/lib/exportMonth.ts, innerhalb von exportMonthPdf:
  // Ersetze den Block: ;(doc as any).autoTable({ ... })
  // durch:
  autoTable(doc, {
    head: head,
    body: body,
    startY: 30,
    theme: 'grid',
    headStyles: { fillColor: [41, 128, 185], textColor: 255 },
    columnStyles: {
      0: { cellWidth: 15, halign: 'center' },
      1: { cellWidth: 30 },
      4: { cellWidth: 20, halign: 'center' }
    }
  })

  doc.save(`${options.fileName}.pdf`)
}

// --- Excel-Export ---
export async function exportMonthExcel(options: ExportOptions) {
  const workbook = new ExcelJS.Workbook()
  const worksheet = workbook.addWorksheet('Leseplan')

  // Spaltenbreiten definieren
  worksheet.columns = [
    { header: options.labels.tag, key: 'tag', width: 10 },
    { header: options.labels.datum, key: 'datum', width: 20 },
    { header: options.labels.ot, key: 'ot', width: 30 },
    { header: options.labels.nt, key: 'nt', width: 30 },
    { header: options.labels.done, key: 'done', width: 10 }
  ]

  // Kopfzeile fett machen
  worksheet.getRow(1).font = { bold: true }

  // Datenzeilen hinzufügen
  options.rows.forEach((row) => {
    worksheet.addRow({
      tag: row.dayLabel,
      datum: row.dateLabel,
      ot: row.ot,
      nt: row.nt,
      done: row.done ? '✓' : ''
    })
  })

  // Datei im Browser erzeugen und Download auslösen
  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${options.fileName}.xlsx`
  link.click()
  URL.revokeObjectURL(url)
}