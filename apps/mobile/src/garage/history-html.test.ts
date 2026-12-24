import { describe, expect, test } from 'bun:test'
import { historyHtml } from './history-html'

const headings = {
  date: 'Fecha',
  service: 'Servicio',
  odometer: 'Kilometraje',
  workshop: 'Taller',
  cost: 'Costo',
}

describe('historyHtml', () => {
  test('writes one row per service and escapes what the rider typed', () => {
    const html = historyHtml({
      title: 'Yamaha FZ 25',
      subtitle: 'ABC12D',
      headings,
      rows: [{ ...headings, workshop: 'Motos <b>R&R</b>' }],
      total: 'Total',
      footer: '',
    })
    expect(html).toContain('<td>Motos &lt;b&gt;R&amp;R&lt;/b&gt;</td>')
    expect(html.match(/<tr>/g)).toHaveLength(2)
  })
})
