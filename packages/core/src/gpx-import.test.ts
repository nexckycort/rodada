import { describe, expect, test } from 'bun:test'
import { tunnel } from '../fixtures/scenarios.ts'
import { analyzeRide } from './analyze.ts'
import { fromGpx } from './gpx-import.ts'
import { toGpx } from './gpx.ts'

const point = (attributes: string, body: string) =>
  `<trkpt ${attributes}>${body}</trkpt>`

const track = (name: string, points: string) =>
  `<gpx><trk>${name}<trkseg>${points}</trkseg></trk></gpx>`

const TIME = '<time>2026-05-02T12:00:00Z</time>'
const LATER = '<time>2026-05-02T12:00:05+00:00</time>'

describe('fromGpx', () => {
  test('reads back what toGpx writes with the same distance', () => {
    const samples = tunnel().samples
    const [ride] = fromGpx(
      toGpx({ name: 'Vuelta a "Suesca" & más', samples, stops: [] })
    )
    expect(ride?.name).toBe('Vuelta a "Suesca" & más')
    expect(ride?.samples).toHaveLength(samples.length)
    const distance = (points: Parameters<typeof analyzeRide>[0]) =>
      analyzeRide(points, { pauses: [], crop: null }).stats.distanceM
    expect(
      Math.abs(distance(ride?.samples ?? []) / distance(samples) - 1)
    ).toBeLessThan(0.05)
  })

  test('accepts other apps: attribute order, quotes, CDATA and extensions', () => {
    const [ride] = fromGpx(
      track(
        '<name><![CDATA[Alto de Letras]]></name>',
        point(
          "lon='-75.4' lat='5.05'",
          `<ele>3600.5</ele>${TIME}<extensions><hr>90</hr></extensions>`
        ) + point('lat="5.06" lon="-75.41"', LATER)
      )
    )
    expect(ride?.name).toBe('Alto de Letras')
    expect(ride?.samples.map((sample) => [sample.lat, sample.alt])).toEqual([
      [5.05, 3600.5],
      [5.06, null],
    ])
  })

  test('orders points and drops repeated, untimed and impossible ones', () => {
    const [ride] = fromGpx(
      track(
        '',
        point('lat="5.06" lon="-75.41"', LATER) +
          point('lat="5.05" lon="-75.4"', TIME) +
          point('lat="5.05" lon="-75.4"', TIME) +
          point('lat="5.05" lon="-75.4"', '') +
          '<trkpt lat="5.07" lon="-75.4"/>' +
          point('lat="95" lon="-75.4"', '<time>2026-05-02T12:00:09Z</time>')
      )
    )
    expect(ride?.name).toBeNull()
    expect(ride?.samples.map((sample) => sample.lat)).toEqual([5.05, 5.06])
  })

  test('returns nothing for planned routes without times or other files', () => {
    expect(
      fromGpx(
        track(
          '',
          point('lat="5" lon="-75"', '') + point('lat="5.1" lon="-75"', '')
        )
      )
    ).toEqual([])
    expect(fromGpx('no soy un gpx')).toEqual([])
  })
})
