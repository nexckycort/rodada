import { describe, expect, test } from 'bun:test'
import type { GpsSample } from '@rodada/core'
import { advance, followSession, isForgotten } from './follow-session'
import type { SavedRoute } from './route-row'

const NOW = 1_800_000_000_000

const route: SavedRoute = {
  id: 'route-1',
  name: 'Al norte',
  source: 'gpx',
  createdAt: NOW,
  distanceM: 11_119,
  gainM: null,
  lossM: null,
  elevation: [],
  loose: false,
  points: [
    { lat: 5, lon: -75, alt: null },
    { lat: 5.1, lon: -75, alt: null },
  ],
}

const northward = (from: number, seconds: number, startT: number) =>
  Array.from({ length: seconds }, (_, index): GpsSample => ({
    t: startT + index * 1000,
    lat: from + index * 0.00015,
    lon: -75,
    alt: null,
    accuracy: 5,
    speed: 16.7,
    heading: 0,
  }))

describe('advance', () => {
  test('moves along the route and tells the latest event', () => {
    const start = followSession(route, NOW)
    const run = advance(start, northward(5, 20, NOW), NOW + 20_000)
    expect(run.event).toBe('joined')
    expect(run.session.progress.alongM).toBeGreaterThan(300)
  })

  test('replays a recovered ride without shouting old news', () => {
    const start = followSession(route, NOW)
    const run = advance(start, northward(5, 20, NOW), NOW + 3_600_000)
    expect(run.event).toBeNull()
    expect(run.session.progress.phase).toBe('onRoute')
  })

  test('ignores what was ridden before choosing the route', () => {
    const start = followSession(route, NOW)
    const run = advance(start, northward(5, 20, NOW - 60_000), NOW)
    expect(run.session.progress).toBe(start.progress)
  })
})

describe('isForgotten', () => {
  test('drops a route chosen another day, never during a ride', () => {
    const nextDay = NOW + 13 * 3_600_000
    expect(isForgotten(NOW, false, NOW + 1000)).toBe(false)
    expect(isForgotten(NOW, false, nextDay)).toBe(true)
    expect(isForgotten(NOW, true, nextDay)).toBe(false)
  })
})
