import { describe, expect, test } from 'bun:test'
import { googleMapsUrl, waypointsAlong, wazeUrl } from './other-apps'

const line = Array.from({ length: 101 }, (_, index) => ({
  lat: 6 + index / 100,
  lon: -75,
}))

describe('open a route in another app', () => {
  test('spreads the stops along the route, from its start', () => {
    const stops = waypointsAlong(line)
    expect(stops).toHaveLength(9)
    expect(stops[0]).toEqual({ lat: 6, lon: -75 })
    expect(stops[4]?.lat).toBeCloseTo(6.45, 2)
  })

  test('spaces the stops by distance, not by number of points', () => {
    const dense = Array.from({ length: 500 }, (_, index) => ({
      lat: 6 + index / 1_000_000,
      lon: -75,
    }))
    const stops = waypointsAlong([...dense, ...line.slice(1)])
    expect(stops.filter((stop) => stop.lat < 6.001)).toHaveLength(1)
  })

  test('never repeats a stop nor the destination on a short route', () => {
    expect(waypointsAlong(line.slice(0, 2))).toEqual([{ lat: 6, lon: -75 }])
  })

  test('keeps the outbound half of a round trip', () => {
    const stops = waypointsAlong([...line, ...line.toReversed().slice(1)])
    expect(Math.max(...stops.map((stop) => stop.lat))).toBeGreaterThan(6.8)
  })

  test('goes to the end of the route', () => {
    const google = new URL(googleMapsUrl(line)).searchParams
    expect(google.get('destination')).toBe('7.000000,-75.000000')
    expect(google.get('waypoints')?.split('|')).toHaveLength(9)
    expect(new URL(wazeUrl(line)).searchParams.get('ll')).toBe(
      '7.000000,-75.000000'
    )
  })
})
