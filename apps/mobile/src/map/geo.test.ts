import { describe, expect, test } from 'bun:test'
import { boundsOf, centerOf, projectTrack, zoomForBounds } from './geo'

const track = [
  { lat: 4.6, lon: -74.1 },
  { lat: 4.7, lon: -74.0 },
  { lat: 4.65, lon: -74.05 },
]

describe('boundsOf', () => {
  test('returns null for an empty track', () => {
    expect(boundsOf([])).toBeNull()
  })
  test('wraps every point', () => {
    expect(boundsOf(track)).toEqual({
      minLat: 4.6,
      minLon: -74.1,
      maxLat: 4.7,
      maxLon: -74.0,
    })
  })
})

describe('centerOf', () => {
  test('is the middle of the bounds', () => {
    const center = centerOf({ minLat: 0, minLon: 0, maxLat: 2, maxLon: 4 })
    expect(center).toEqual({ lat: 1, lon: 2 })
  })
})

describe('zoomForBounds', () => {
  test('zooms out for wider tracks', () => {
    const city = zoomForBounds({
      minLat: 4.6,
      minLon: -74.1,
      maxLat: 4.7,
      maxLon: -74,
    })
    const country = zoomForBounds({
      minLat: 0,
      minLon: -78,
      maxLat: 10,
      maxLon: -68,
    })
    expect(city).toBeGreaterThan(country)
  })
  test('caps the zoom for a single point', () => {
    expect(
      zoomForBounds({ minLat: 1, minLon: 1, maxLat: 1, maxLon: 1 })
    ).toBeLessThanOrEqual(17)
  })
})

describe('projectTrack', () => {
  test('keeps every point inside the box with north up', () => {
    const points = projectTrack(track, 100, 60, 4)
    expect(points).toHaveLength(3)
    points.forEach((point) => {
      expect(point.x).toBeGreaterThanOrEqual(4 - 1e-6)
      expect(point.x).toBeLessThanOrEqual(96 + 1e-6)
      expect(point.y).toBeGreaterThanOrEqual(4 - 1e-6)
      expect(point.y).toBeLessThanOrEqual(56 + 1e-6)
    })
    expect(points[1]?.y).toBeLessThan(points[0]?.y ?? 0)
  })
})
