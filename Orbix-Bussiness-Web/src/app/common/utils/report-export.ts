import * as FileSaver from 'file-saver';

declare var pdfMake: any;

/**
 * One look for every report: the same definition gives the PDF and the Excel file.
 * A report lists its columns once (header, value, alignment, money or not, totalled or not)
 * and the rows; the company header, the title, the filters, the table and its totals,
 * and the page footer are drawn here.
 */

export type ReportAlign = 'left' | 'right' | 'center'
export type ReportType = 'text' | 'money' | 'number'

export interface ReportColumn {
  header: string
  /** The value of the row in this column: a field name or a function of the row */
  value: string | ((row: any, index: number) => any)
  type?: ReportType
  align?: ReportAlign
  /** PDF width: a number of points, '*' to take the space left, or 'auto' */
  width?: number | '*' | 'auto'
  /** Shows the sum of this column in the totals row */
  total?: boolean
  /** Left out of the PDF (the Excel file keeps every column) */
  excelOnly?: boolean
  /** Left out of the Excel file */
  pdfOnly?: boolean
}

export interface ReportBrand {
  name: string
  contact: string
  /** A PNG or JPEG data URL, or '' */
  logo: string
}

export interface ReportSpec {
  title: string
  /** The filters, e.g. ['From 2026-12-01 to 2026-12-20', 'Technician: All'] */
  filters?: string[]
  columns: ReportColumn[]
  rows: any[]
  fileName: string
  brand: ReportBrand
  orientation?: 'portrait' | 'landscape'
  /** Label of the totals row; no totals row when no column is totalled */
  totalLabel?: string
  /** Extra figures shown under the title, e.g. [['Jobs', '12'], ['Paid', '250,000.00']] */
  summary?: [string, string][]
}

const NAVY = '#1f3b63'
const NAVY_ARGB = 'FF1F3B63'
const ZEBRA = '#f3f6fa'
const ZEBRA_ARGB = 'FFF3F6FA'
const LINE = '#d9e0ea'
const TOTAL_FILL = '#e3eaf4'
const TOTAL_ARGB = 'FFE3EAF4'
const MUTED = '#6b7787'

export function money(value: any): string {
  const n = +value || 0
  return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function valueOf(column: ReportColumn, row: any, index: number): any {
  return typeof column.value === 'function' ? column.value(row, index) : row?.[column.value]
}

function alignOf(column: ReportColumn): ReportAlign {
  return column.align ?? (column.type === 'money' || column.type === 'number' ? 'right' : 'left')
}

function textOf(column: ReportColumn, value: any): string {
  if (value === null || value === undefined || value === '') return ''
  if (column.type === 'money') return money(value)
  if (column.type === 'number') return (+value || 0).toLocaleString('en-US')
  return String(value)
}

function totalOf(spec: ReportSpec, column: ReportColumn): number {
  return spec.rows.reduce((sum, row, i) => sum + (+valueOf(column, row, i) || 0), 0)
}

function printedBy(): string {
  const user = localStorage.getItem('user-name') || ''
  const now = new Date()
  const stamp = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
    + ' ' + now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  return (user ? 'Printed by ' + user + ' · ' : 'Printed ') + stamp
}

/** The PDF document of a report */
// Lets a long unbroken word (a long name, a code) wrap inside its cell instead of widening the table
function breakable(text: string): string {
  return text.replace(/\S{18,}/g, word => word.replace(/(.{12})/g, '$1\u200B'))
}

// Every column gets a number, and together they fill exactly the width between the margins: '*' and 'auto'
// columns share what the fixed ones leave, and fixed ones shrink when they alone would not fit.
// With numbers only, pdfmake wraps long text inside the cell instead of widening the table past the margin.
function fitWidths(columns: ReportColumn[], available: number): number[] {
  const padding = 11 // paddingLeft + paddingRight of the table layout, and the line
  const content = available - padding * columns.length
  const flexible = columns.filter(c => typeof c.width !== 'number').length
  const fixed = columns.reduce((sum, c) => sum + (typeof c.width === 'number' ? c.width : 0), 0)
  const minFlexible = 50
  const scale = fixed > 0 && fixed > content - minFlexible * flexible ? Math.max(content - minFlexible * flexible, 0) / fixed : 1
  const widths = columns.map(c => typeof c.width === 'number' ? Math.max(16, Math.floor(c.width * scale)) : 0)
  const share = flexible ? Math.floor((content - widths.reduce((a, b) => a + b, 0)) / flexible) : 0
  return widths.map((w, i) => typeof columns[i].width === 'number' ? w : Math.max(share, 16))
}

export function reportPdfDefinition(spec: ReportSpec): any {
  const columns = spec.columns.filter(c => !c.excelOnly)
  const hasTotals = columns.some(c => c.total)
  const landscape = (spec.orientation ?? 'landscape') === 'landscape'
  const pageWidth = landscape ? 842 : 595
  const margin = 32

  const body: any[] = [columns.map(c => ({ text: c.header, style: 'th', alignment: alignOf(c) }))]
  spec.rows.forEach((row, i) => body.push(columns.map(c => ({ text: breakable(textOf(c, valueOf(c, row, i))), style: 'td', alignment: alignOf(c) }))))
  if (hasTotals) {
    // The label sits in the columns before the first totalled one
    const first = columns.findIndex(c => c.total)
    const totalsRow: any[] = []
    if (first > 0) {
      totalsRow.push({ text: spec.totalLabel ?? 'Total', style: 'tt', alignment: 'right', colSpan: first })
      for (let k = 1; k < first; k++) totalsRow.push({})
    }
    columns.slice(Math.max(first, 0)).forEach(c => totalsRow.push(
      { text: c.total ? money(totalOf(spec, c)) : '', style: 'tt', alignment: alignOf(c) }))
    body.push(totalsRow)
  }

  const logo = spec.brand.logo ? { image: spec.brand.logo, fit: [54, 54], width: 60 } : { text: '', width: 0 }
  const summary = spec.summary?.length ? [{
    margin: [0, 0, 0, 8],
    columns: spec.summary.map(([label, value]) => ({
      width: 'auto',
      table: { body: [[{ stack: [{ text: label.toUpperCase(), style: 'chipLabel' }, { text: value, style: 'chipValue' }], margin: [8, 4, 8, 4] }]] },
      layout: { hLineColor: () => LINE, vLineColor: () => LINE, fillColor: () => '#f8fafc' },
    })),
    columnGap: 8,
  }] : []

  return {
    pageSize: 'A4',
    pageOrientation: landscape ? 'landscape' : 'portrait',
    pageMargins: [margin, 96, margin, 44],
    info: { title: spec.title },
    header: () => ({
      margin: [margin, 22, margin, 0],
      stack: [
        {
          columns: [
            logo,
            {
              width: '*', margin: [spec.brand.logo ? 10 : 0, 4, 0, 0],
              stack: [
                { text: spec.brand.name, style: 'company' },
                { text: spec.brand.contact, style: 'contact' },
              ],
            },
            { width: 'auto', margin: [0, 8, 0, 0], text: spec.title.toUpperCase(), style: 'headerTitle' },
          ],
        },
        { canvas: [{ type: 'line', x1: 0, y1: 8, x2: pageWidth - 2 * margin, y2: 8, lineWidth: 2, lineColor: NAVY }] },
      ],
    }),
    footer: (page: number, pages: number) => ({
      margin: [margin, 10, margin, 0],
      stack: [
        { canvas: [{ type: 'line', x1: 0, y1: 0, x2: pageWidth - 2 * margin, y2: 0, lineWidth: 0.5, lineColor: LINE }] },
        {
          margin: [0, 5, 0, 0],
          columns: [
            { text: printedBy(), style: 'foot' },
            { text: 'Page ' + page + ' of ' + pages, style: 'foot', alignment: 'right' },
          ],
        },
      ],
    }),
    content: [
      { text: spec.title, style: 'title' },
      ...(spec.filters?.length ? [{ text: spec.filters.join('   ·   '), style: 'filters' }] : []),
      ...summary,
      {
        table: { headerRows: 1, dontBreakRows: true, widths: fitWidths(columns, pageWidth - 2 * margin), body },
        layout: {
          fillColor: (row: number) => row === 0 ? NAVY : (hasTotals && row === body.length - 1) ? TOTAL_FILL : (row % 2 === 0 ? ZEBRA : null),
          hLineWidth: (i: number, node: any) => (i === 0 || i === node.table.body.length) ? 0 : (hasTotals && i === node.table.body.length - 1 ? 1 : 0.5),
          hLineColor: (i: number, node: any) => (hasTotals && i === node.table.body.length - 1) ? NAVY : LINE,
          vLineWidth: () => 0,
          paddingLeft: () => 5, paddingRight: () => 5, paddingTop: () => 4, paddingBottom: () => 4,
        },
      },
      ...(spec.rows.length === 0 ? [{ text: 'No records for these filters', style: 'empty' }] : []),
    ],
    styles: {
      company: { fontSize: 14, bold: true, color: NAVY },
      contact: { fontSize: 8, color: MUTED, margin: [0, 2, 0, 0] },
      headerTitle: { fontSize: 9, bold: true, color: MUTED, characterSpacing: 1 },
      title: { fontSize: 16, bold: true, color: NAVY, margin: [0, 0, 0, 3] },
      filters: { fontSize: 9, color: MUTED, margin: [0, 0, 0, 10] },
      chipLabel: { fontSize: 6.5, color: MUTED, bold: true },
      chipValue: { fontSize: 11, bold: true, color: NAVY },
      th: { fontSize: 8, bold: true, color: 'white' },
      td: { fontSize: 8, color: '#1d2530' },
      tt: { fontSize: 8.5, bold: true, color: NAVY },
      foot: { fontSize: 7.5, color: MUTED },
      empty: { fontSize: 9, italics: true, color: MUTED, margin: [0, 12, 0, 0], alignment: 'center' },
    },
    defaultStyle: { fontSize: 8 },
  }
}

/** Downloads the report as a PDF file */
export function downloadReportPdf(spec: ReportSpec) {
  pdfMake.createPdf(reportPdfDefinition(spec)).download(spec.fileName + '.pdf')
}

/** Opens the report as a PDF in a new tab, for printing */
export function openReportPdf(spec: ReportSpec) {
  pdfMake.createPdf(reportPdfDefinition(spec)).open()
}

/** Downloads the report as an Excel file, styled like the PDF */
export async function downloadReportExcel(spec: ReportSpec) {
  // Loaded only when an Excel file is made, so the pages stay light
  const ExcelJS: any = (await import('exceljs')).default ?? (await import('exceljs'))
  const columns = spec.columns.filter(c => !c.pdfOnly)
  const hasTotals = columns.some(c => c.total)
  const count = columns.length

  const book = new ExcelJS.Workbook()
  book.creator = spec.brand.name
  book.created = new Date()
  const sheet = book.addWorksheet(spec.title.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31), {
    pageSetup: { orientation: spec.orientation ?? 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 },
  })

  // The heading: logo, company, contact, title, filters, printed by
  const textFrom = spec.brand.logo && count > 2 ? 2 : 1
  const lastCol = Math.max(count, textFrom)
  const heading = [
    { text: spec.brand.name, font: { bold: true, size: 15, color: { argb: NAVY_ARGB } } },
    { text: spec.brand.contact, font: { size: 9, color: { argb: 'FF6B7787' } } },
    { text: spec.title, font: { bold: true, size: 13, color: { argb: NAVY_ARGB } } },
    { text: (spec.filters ?? []).join('   ·   '), font: { italic: true, size: 9, color: { argb: 'FF6B7787' } } },
    { text: printedBy(), font: { size: 8, color: { argb: 'FF6B7787' } } },
  ]
  heading.forEach((h, i) => {
    const row = sheet.getRow(i + 1)
    sheet.mergeCells(i + 1, textFrom, i + 1, lastCol)
    const cell = row.getCell(textFrom)
    cell.value = h.text
    cell.font = h.font
    cell.alignment = { vertical: 'middle' }
    row.height = i === 0 ? 22 : 16
  })
  if (spec.brand.logo && textFrom === 2) {
    const [, extension, base64] = /^data:image\/(png|jpeg);base64,(.*)$/.exec(spec.brand.logo) ?? []
    if (base64) {
      const image = book.addImage({ base64, extension: extension === 'jpeg' ? 'jpeg' : 'png' })
      sheet.addImage(image, { tl: { col: 0.15, row: 0.2 }, ext: { width: 64, height: 64 } })
    }
  }
  // A coloured rule under the heading
  const rule = sheet.getRow(heading.length + 1)
  rule.height = 4
  for (let c = 1; c <= count; c++) rule.getCell(c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY_ARGB } }

  // The table
  const headerRowNo = heading.length + 3
  const thin = { style: 'thin', color: { argb: 'FFD9E0EA' } }
  const header = sheet.getRow(headerRowNo)
  columns.forEach((c, i) => {
    const cell = header.getCell(i + 1)
    cell.value = c.header
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY_ARGB } }
    cell.alignment = { vertical: 'middle', horizontal: alignOf(c), wrapText: true }
    cell.border = { top: thin, left: thin, bottom: thin, right: thin }
  })
  header.height = 22

  spec.rows.forEach((row, r) => {
    const line = sheet.getRow(headerRowNo + 1 + r)
    columns.forEach((c, i) => {
      const cell = line.getCell(i + 1)
      const v = valueOf(c, row, r)
      cell.value = (c.type === 'money' || c.type === 'number') ? (v === '' || v === null || v === undefined ? null : +v || 0) : (v ?? '')
      if (c.type === 'money') cell.numFmt = '#,##0.00'
      if (c.type === 'number') cell.numFmt = '#,##0'
      cell.alignment = { vertical: 'middle', horizontal: alignOf(c) }
      cell.border = { top: thin, left: thin, bottom: thin, right: thin }
      cell.font = { size: 10 }
      if (r % 2 === 1) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA_ARGB } }
    })
  })

  const lastDataRow = headerRowNo + spec.rows.length
  if (hasTotals) {
    const line = sheet.getRow(lastDataRow + 1)
    const first = columns.findIndex(c => c.total)
    columns.forEach((c, i) => {
      const cell = line.getCell(i + 1)
      if (c.total) {
        const letter = sheet.getColumn(i + 1).letter
        cell.value = spec.rows.length
          ? { formula: `SUM(${letter}${headerRowNo + 1}:${letter}${lastDataRow})`, result: totalOf(spec, c) }
          : 0
        cell.numFmt = c.type === 'number' ? '#,##0' : '#,##0.00'
      } else if (i === first - 1 || (first === 0 && i === 0)) {
        cell.value = spec.totalLabel ?? 'Total'
      }
      cell.font = { bold: true, size: 10, color: { argb: NAVY_ARGB } }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: TOTAL_ARGB } }
      cell.alignment = { vertical: 'middle', horizontal: c.total ? 'right' : (i === first - 1 ? 'right' : 'left') }
      cell.border = { top: { style: 'medium', color: { argb: NAVY_ARGB } }, bottom: { style: 'medium', color: { argb: NAVY_ARGB } }, left: thin, right: thin }
    })
    line.height = 20
  }

  // Column widths from the longest text, the header frozen, a filter on each column
  columns.forEach((c, i) => {
    const lengths = [c.header.length, ...spec.rows.slice(0, 500).map((row, r) => textOf(c, valueOf(c, row, r)).length)]
    if (hasTotals && c.total) lengths.push(money(totalOf(spec, c)).length)
    sheet.getColumn(i + 1).width = Math.min(45, Math.max(9, Math.max(...lengths) + 3))
  })
  if (spec.brand.logo && textFrom === 2) sheet.getColumn(1).width = Math.max(sheet.getColumn(1).width ?? 9, 11)
  sheet.views = [{ state: 'frozen', ySplit: headerRowNo }]
  if (spec.rows.length) sheet.autoFilter = { from: { row: headerRowNo, column: 1 }, to: { row: lastDataRow, column: count } }

  const buffer = await book.xlsx.writeBuffer()
  FileSaver.saveAs(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), spec.fileName + '.xlsx')
}
