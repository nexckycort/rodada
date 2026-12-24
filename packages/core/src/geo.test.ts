import { describe, expect, test } from 'bun:test'
import { haversineM, hideEnds, simplify } from './geo.ts'

describe('geo', () => {
  test('haversine distance', () => {
    expect(haversineM({ lat: 0, lon: 0 }, { lat: 1, lon: 0 })).toBeCloseTo(
      111_195,
      -1
    )
    expect(
      haversineM({ lat: 6.2442, lon: -75.5812 }, { lat: 6.2442, lon: -75.5812 })
    ).toBe(0)
  })

  test('hides both ends of a ride without touching the middle', () => {
    const track = Array.from({ length: 101 }, (_, index) => ({
      lat: 6 + index * 0.001,
      lon: -75,
    }))
    const shown = hideEnds(track, 300)
    expect(shown[0]).toEqual(track[3])
    expect(shown.at(-1)).toEqual(track[97])
    expect(hideEnds(track.slice(0, 3), 300)).toEqual([])
    expect(hideEnds([], 300)).toEqual([])
  })

  test('simplify drops points within tolerance and keeps corners', () => {
    const line = Array.from({ length: 50 }, (_, index) => ({
      lat: 6 + index * 0.0001,
      lon: -75 + (index % 2) * 0.00001,
    }))
    const corner = [
      ...line,
      ...line.map((point) => ({
        lat: 6.0049,
        lon: point.lon + (point.lat - 6),
      })),
    ]
    expect(simplify(line, 5)).toHaveLength(2)
    expect(simplify(corner, 5).length).toBeLessThanOrEqual(4)
    expect(simplify(corner, 5)).toContainEqual({ lat: 6.0049, lon: -75 })
    expect(simplify(line, 0.1).length).toBeGreaterThan(40)
    expect(simplify([], 5)).toEqual([])
  })
})
