// Export einer Monatstabelle als PDF oder Excel.
// jsPDF und ExcelJS werden erst beim Klick geladen, damit die Seite schnell startet.

export type ExportRow = {
  dayLabel: string // Lesetag-Nummer, bei Sonntagen leer
  dateLabel: string
  ot: string
  nt: string
  kind: 'read' | 'rest' | 'reserve'
  done: boolean
}

export type ExportLabels = {
  tag: string
  datum: string
  ot: string
  nt: string
  done: string
  rest: string
  reserve: string
}

export type ExportOptions = {
  title: string
  sheetName: string
  fileName: string // ohne Endung
  labels: ExportLabels
  rows: ExportRow[]
}

function download(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

type PdfCell = string | { content: string; colSpan: number; styles: { fontStyle: 'italic' } }

export async function exportMonthPdf({ title, fileName, labels, rows }: ExportOptions) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  doc.setFontSize(16)
  doc.text(title, 14, 16)

  const body: PdfCell[][] = rows.map((r) => {
    if (r.kind === 'read') return [r.dayLabel, r.dateLabel, r.ot, r.nt, '']
    const text = r.kind === 'rest' ? labels.rest : labels.reserve
    return [r.dayLabel, r.dateLabel, { content: text, colSpan: 2, styles: { fontStyle: 'italic' } }, '']
  })

  autoTable(doc, {
    startY: 22,
    head: [[labels.tag, labels.datum, labels.ot, labels.nt, labels.done]],
    body,
    styles: { fontSize: 9, cellPadding: 2.2, valign: 'middle' },
    headStyles: { fillColor: [60, 60, 60] },
    columnStyles: {
      0: { cellWidth: 14, halign: 'center' },
      1: { cellWidth: 28 },
      4: { cellWidth: 20, halign: 'center' }
    },
    didParseCell: (data) => {
      if (data.section !== 'body') return
      if (rows[data.row.index]?.kind === 'rest') {
        data.cell.styles.fillColor = [240, 240, 240]
        data.cell.styles.textColor = [130, 130, 130]
      }
    },
    // Kästchen zum Abhaken (ausgefüllt mit Haken, wenn schon gelesen)
    didDrawCell: (data) => {
      if (data.section !== 'body' || data.column.index !== 4) return
      const r = rows[data.row.index]
      if (!r || r.kind !== 'read') return
      const size = 4
      const x = data.cell.x + (data.cell.width - size) / 2
      const y = data.cell.y + (data.cell.height - size) / 2
      doc.setDrawColor(80)
      doc.setLineWidth(0.3)
      doc.rect(x, y, size, size)
      if (r.done) {
        doc.setLineWidth(0.6)
        doc.line(x + 0.8, y + 2.2, x + 1.8, y + 3.2)
        doc.line(x + 1.8, y + 3.2, x + 3.4, y + 0.9)
      }
    }
  })

  doc.save(`${fileName}.pdf`)
}

export async function exportMonthExcel({ sheetName, fileName, labels, rows }: ExportOptions) {
  const ExcelJS = (await import('exceljs')).default

  const wb = new ExcelJS.Workbook()
  const ws = wb.addWorksheet(sheetName.slice(0, 31))
  ws.columns = [
    { header: labels.tag, key: 'tag', width: 8 },
    { header: labels.datum, key: 'date', width: 16 },
    { header: labels.ot, key: 'ot', width: 42 },
    { header: labels.nt, key: 'nt', width: 34 },
    { header: labels.done, key: 'done', width: 10 }
  ]

  rows.forEach((r) => {
    const row = ws.addRow({
      tag: r.dayLabel === '' ? '' : Number(r.dayLabel),
      date: r.dateLabel,
      ot: r.kind === 'read' ? r.ot : r.kind === 'rest' ? labels.rest : labels.reserve,
      nt: r.kind === 'read' ? r.nt : '',
      done: r.kind === 'read' && r.done ? '✓' : ''
    })
    if (r.kind === 'rest') {
      row.font = { italic: true, color: { argb: 'FF888888' } }
      row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F5F5' } }
    }
  })

  const header = ws.getRow(1)
  header.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3C3C3C' } }
  ws.views = [{ state: 'frozen', ySplit: 1 }]
  ws.eachRow((row) => {
    row.alignment = { vertical: 'top', wrapText: true }
  })
  ws.getColumn('tag').alignment = { vertical: 'top', horizontal: 'center' }
  ws.getColumn('done').alignment = { vertical: 'top', horizontal: 'center' }

  const buffer = await wb.xlsx.writeBuffer()
  download(
    new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    `${fileName}.xlsx`
  )
}
