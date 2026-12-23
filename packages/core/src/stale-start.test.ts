import { describe, expect, test } from 'bun:test'
import { urbanWithLights } from '../fixtures/scenarios.ts'
import { analyzeRide } from './analyze.ts'
import type { GpsSample } from './model.ts'
import { dropStaleStart } from './stale-start.ts'

const ride = urbanWithLights().samples
const staleFixes = (count: number) =>
  ride.slice(0, 1).flatMap((first) =>
    Array.from({ length: count }, (_, index): GpsSample => ({
      ...first,
      t: first.t - (count - index) * 1000,
      lat: 37.42,
      lon: -122.08,
      speed: 0,
    }))
  )

describe('dropStaleStart', () => {
  for (const count of [1, 5]) {
    test(`${count} fixes from another place do not change the ride`, () => {
      const samples = [...staleFixes(count), ...ride]
      expect(dropStaleStart(samples)).toEqual(ride)
      expect(analyzeRide(samples)).toEqual(analyzeRide(ride))
    })
  }
  test('keeps a normal ride whole', () => {
    expect(dropStaleStart(ride)).toEqual(ride)
  })
  test('keeps the start when only one later fix is wrong', () => {
    const samples = ride.map((sample, index) =>
      index === 1 ? { ...sample, lat: 37.42 } : sample
    )
    expect(dropStaleStart(samples)).toEqual(samples)
  })
  test('keeps an empty ride empty', () => {
    expect(dropStaleStart([])).toEqual([])
  })
})
