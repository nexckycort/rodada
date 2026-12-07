import { describe, expect, test } from 'bun:test'
import { tunnel } from '../fixtures/scenarios.ts'
import { toGpx } from './gpx.ts'
import type { Stop } from './model.ts'

const stop: Stop = {
  id: 'stop-1',
  startedAt: Date.UTC(2026, 11, 6, 12, 5),
  endedAt: Date.UTC(2026, 11, 6, 12, 20),
  durationS: 900,
  lat: 6.25,
  lon: -75.58,
  kind: 'meetup',
  placeName: 'OXXO <La 70> & amigas',
  note: null,
  expense: null,
  fuel: null,
  photos: [],
}

const tagsBalanced = (xml: string) => {
  const stack: string[] = []
  for (const match of xml.matchAll(/<(\/?)([\w:]+)[^>]*?(\/?)>/g)) {
    if (match[3] === '/') continue
    if (match[1] === '') stack.push(match[2] ?? '')
    if (match[1] === '/' && stack.pop() !== match[2]) return false
  }
  return stack.length === 0
}

describe('toGpx', () => {
  test('produces GPX 1.1 with a track and a waypoint per stop', () => {
    const samples = tunnel().samples
    const gpx = toGpx({ name: 'Rodada a "Santa Fe"', samples, stops: [stop] })
    expect(
      gpx.startsWith(
        '<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1"'
      )
    ).toBe(true)
    expect(gpx).toContain('xmlns="http://www.topografix.com/GPX/1/1"')
    expect(tagsBalanced(gpx.replace(/<\?xml[^>]*>/, ''))).toBe(true)
    expect(gpx.match(/<trkpt /g)).toHaveLength(samples.length)
    expect(gpx.match(/<wpt /g)).toHaveLength(1)
    expect(gpx.indexOf('<wpt')).toBeLessThan(gpx.indexOf('<trk>'))
    expect(gpx).toContain('<name>OXXO &lt;La 70&gt; &amp; amigas</name>')
    expect(gpx).toContain('<name>Rodada a &quot;Santa Fe&quot;</name>')
    expect(gpx).toContain(
      `<time>${new Date(samples[0]?.t ?? 0).toISOString()}</time>`
    )
    expect(gpx).toContain('<type>meetup</type>')
  })

  test('names unnamed stops by duration and handles an empty ride', () => {
    const gpx = toGpx({
      name: 'x',
      samples: [],
      stops: [{ ...stop, placeName: null, kind: null }],
    })
    expect(gpx).toContain('<name>Parada 15 min</name>')
    expect(gpx).not.toContain('<trkpt')
  })
})
