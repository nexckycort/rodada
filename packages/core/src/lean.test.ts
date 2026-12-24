import { describe, expect, test } from 'bun:test'
import { synthesizeBends } from '../fixtures/curves.ts'
import {
  homeOxxoBreakfast,
  longRide,
  tunnel,
  urbanWithLights,
} from '../fixtures/scenarios.ts'
import { analyzeLean, leanDeg } from './lean.ts'
import type { GpsSample } from './model.ts'

const straight = { seconds: 60, kmh: 60 }
const rightBend = { seconds: 8, kmh: 60, turnDegPerS: 15 }
const leftBend = { seconds: 8, kmh: 60, turnDegPerS: -20 }

const truth = (turnDegPerS: number) => leanDeg(60 / 3.6, turnDegPerS)

const replaceAt = (
  samples: readonly GpsSample[],
  index: number,
  patch: Partial<GpsSample>
) =>
  samples.map((sample, at) => (at === index ? { ...sample, ...patch } : sample))

describe('analyzeLean', () => {
  test('follows the physics of a balanced turn', () => {
    expect(leanDeg(20, 0)).toBe(0)
    expect(leanDeg(9.80665, 180 / Math.PI)).toBeCloseTo(45, 6)
    expect(leanDeg(20, -10)).toBeCloseTo(-leanDeg(20, 10), 6)
  })

  for (const heading of [true, false]) {
    test(`measures each side within five degrees (device course: ${heading})`, () => {
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
        const lean = analyzeLean(
          synthesizeBends([straight, rightBend, straight, leftBend, straight], {
            heading,
            seed,
          })
        )
        if (lean === null) throw new Error('no lean')
        expect(Math.abs(lean.maxRightDeg - truth(15))).toBeLessThan(5)
        expect(Math.abs(lean.maxLeftDeg + truth(-20))).toBeLessThan(5)
      }
    })
  }

  test('spreads the measured time over the buckets', () => {
    const lean = analyzeLean(
      synthesizeBends([straight, rightBend, straight, leftBend, straight], {
        heading: true,
        noiseM: 0,
        headingNoiseDeg: 0,
      })
    )
    if (lean === null) throw new Error('no lean')
    const total = lean.buckets.reduce(
      (sum, bucket) => sum + bucket.leftS + bucket.rightS,
      0
    )
    expect(total).toBeCloseTo(lean.measuredS, 6)
    expect(lean.buckets[0]?.leftS).toBe(0)
    expect(lean.buckets[2]?.rightS).toBeGreaterThanOrEqual(6)
    expect(lean.buckets[3]?.leftS).toBeGreaterThanOrEqual(6)
    expect(lean.buckets[4]).toEqual({
      fromDeg: 40,
      toDeg: null,
      leftS: 0,
      rightS: 0,
    })
  })

  test('straight rides with GPS noise barely lean', () => {
    for (const trace of [
      urbanWithLights(),
      homeOxxoBreakfast(),
      longRide(2),
      tunnel(),
    ]) {
      const lean = analyzeLean(trace.samples)
      if (lean === null) throw new Error('no lean')
      expect(lean.maxLeftDeg).toBeLessThan(12)
      expect(lean.maxRightDeg).toBeLessThan(12)
    }
  })

  test('a jump, a stuck course or a wild course are not a lean', () => {
    const clean = synthesizeBends([straight, straight], {
      heading: true,
      noiseM: 0,
      headingNoiseDeg: 0,
    })
    const spoiled = [
      replaceAt(clean, 50, { lat: (clean[50]?.lat ?? 0) + 0.0004 }),
      replaceAt(clean, 50, { heading: 90 }),
      clean.map((sample) => ({ ...sample, heading: 180 })),
    ]
    for (const samples of spoiled) {
      const lean = analyzeLean(samples)
      expect(lean?.maxLeftDeg).toBeLessThan(10)
      expect(lean?.maxRightDeg).toBeLessThan(10)
    }
  })

  test('slow turns do not count and without data there is no estimate', () => {
    const parking = synthesizeBends(
      [{ seconds: 90, kmh: 12, turnDegPerS: 40 }],
      { heading: true }
    )
    expect(analyzeLean(parking)).toBeNull()
    expect(analyzeLean([])).toBeNull()
  })

  test('respects the crop', () => {
    const samples = synthesizeBends([straight, straight, leftBend], {
      heading: true,
      noiseM: 0,
      headingNoiseDeg: 0,
    })
    const cropped = analyzeLean(samples, {
      crop: { from: samples[0]?.t ?? 0, to: samples[110]?.t ?? 0 },
    })
    expect(analyzeLean(samples)?.maxLeftDeg).toBeGreaterThan(25)
    expect(cropped?.maxLeftDeg).toBeLessThan(1)
  })
})
