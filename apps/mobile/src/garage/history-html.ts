import { themes } from '@rodada/theme'

const colors = themes.light

export type HistoryRow = {
  readonly date: string
  readonly service: string
  readonly odometer: string
  readonly workshop: string
  readonly cost: string
}

export type HistoryReport = {
  readonly title: string
  readonly subtitle: string
  readonly headings: HistoryRow
  readonly rows: readonly HistoryRow[]
  readonly total: string
  readonly footer: string
}

const COLUMNS = ['date', 'service', 'odometer', 'workshop', 'cost'] as const

export const historyHtml = (report: HistoryReport) => `<!doctype html>
<html><head><meta charset="utf-8"><style>
  @page { margin: 36px }
  body { font: 13px -apple-system, Roboto, sans-serif; color: ${colors.foreground} }
  h1 { font-size: 24px; margin: 0 0 4px }
  p { color: ${colors.mutedForeground}; margin: 0 0 20px }
  table { width: 100%; border-collapse: collapse }
  th { text-align: left; font-size: 11px; color: ${colors.mutedForeground}; border-bottom: 2px solid ${colors.primary}; padding: 6px 8px 6px 0 }
  td { border-bottom: 1px solid ${colors.border}; padding: 8px 8px 8px 0; vertical-align: top }
  tr { page-break-inside: avoid }
  th:last-child, td:last-child { text-align: right; padding-right: 0; white-space: nowrap }
  .total { font-weight: 700; text-align: right; margin: 14px 0 28px; color: ${colors.foreground} }
</style></head><body>
<h1>${escapeHtml(report.title)}</h1>
<p>${escapeHtml(report.subtitle)}</p>
<table><thead>${tableRow('th', report.headings)}</thead>
<tbody>${report.rows.map((row) => tableRow('td', row)).join('')}</tbody></table>
<p class="total">${escapeHtml(report.total)}</p>
<p>${escapeHtml(report.footer)}</p>
</body></html>`

const tableRow = (cell: 'th' | 'td', row: HistoryRow) =>
  `<tr>${COLUMNS.map((column) => `<${cell}>${escapeHtml(row[column])}</${cell}>`).join('')}</tr>`

const escapeHtml = (value: string) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
