import { describe, expect, test } from 'bun:test'
import { path, rideAlong } from '../../fixtures/routes.ts'
import { homeOxxoBreakfast, longRide } from '../../fixtures/scenarios.ts'
import { analyzeRide } from '../analyze.ts'
import { shapeFromRide, shapeRoute, thinBetween } from './shape.ts'

const flat = (points: ReturnType<typeof path>) =>
  points.map((point) => ({ ...point, alt: null }))

describe('shapeRoute', () => {
  test('needs somewhere to go', () => {
    expect(shapeRoute([])).toBeNull()
    expect(shapeRoute(flat(path([0, 0], [0, 0], [0, 10])))).toBeNull()
  })

  test('drops repeated points and keeps the length', () => {
    const shape = shapeRoute(
      flat(path([0, 0], [0, 0], [0, 100], [0, 200], [100, 200]))
    )
    expect(shape?.points).toHaveLength(3)
    expect(shape?.distanceM).toBeCloseTo(300, 0)
    expect(shape?.gainM).toBeNull()
    expect(shape?.loose).toBe(false)
  })

  test('knows a handful of far points is not a road', () => {
    expect(shapeRoute(flat(path([0, 0], [3000, 0], [6000, 900])))?.loose).toBe(
      true
    )
  })

  test('measures the climb when the file has altitude', () => {
    const shape = shapeRoute(
      path(...Array.from({ length: 60 }, (_, i) => [i * 20, 0] as const)).map(
        (point, index) => ({ ...point, alt: 1500 + index * 5 })
      )
    )
    expect(shape?.gainM).toBeGreaterThan(270)
    expect(shape?.lossM).toBe(0)
    expect(shape?.elevation.length).toBeGreaterThan(10)
  })
})

describe('shapeFromRide', () => {
  test('keeps the distance of the ride without the drift of its stops', () => {
    const samples = homeOxxoBreakfast().samples
    const shape = shapeFromRide(samples)
    const ridden = analyzeRide(samples).stats.distanceM
    expect(Math.abs((shape?.distanceM ?? 0) / ridden - 1)).toBeLessThan(0.05)
    expect(shape?.loose).toBe(false)
  })

  test('fits a whole day in a few thousand points', () => {
    expect(shapeFromRide(longRide(8).samples)?.points.length).toBeLessThan(5001)
  })

  test('ignores imprecise positions', () => {
    const road = path([0, 0], [0, 3000])
    const samples = rideAlong(road).map((sample, index) =>
      index % 10 === 5
        ? { ...sample, lat: sample.lat + 0.05, accuracy: 500 }
        : sample
    )
    expect(shapeFromRide(samples)?.distanceM).toBeCloseTo(3000, -2)
  })
})

describe('thinBetween', () => {
  const road = flat(
    path(...Array.from({ length: 101 }, (_, index) => [index * 10, 0] as const))
  )

  test('keeps the marked points and tells where they ended', () => {
    const thinned = thinBetween(road, [0, 40, 40, 100])
    expect(thinned.points).toEqual(
      [road[0], road[40], road[100]].flatMap((p) => p ?? [])
    )
    expect(thinned.marks).toEqual([0, 1, 1, 2])
  })

  test('has nothing to do without points', () => {
    expect(thinBetween([], [])).toEqual({ points: [], marks: [] })
  })
})
