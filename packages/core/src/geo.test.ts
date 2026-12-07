import { describe, expect, test } from 'bun:test'
import { haversineM, simplify } from './geo.ts'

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
