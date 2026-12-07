import { describe, expect, test } from 'bun:test'
import { homeOxxoBreakfast } from '../fixtures/scenarios.ts'
import type { GpsSample } from './model.ts'
import { decodeSamples, encodeSamples } from './track-codec.ts'

describe('track codec', () => {
  test('round-trips samples within the declared precision', () => {
    const samples: GpsSample[] = [
      ...homeOxxoBreakfast().samples.slice(0, 500),
      {
        t: 1_796_560_000_123,
        lat: -33.4489,
        lon: -70.6693,
        alt: null,
        accuracy: null,
        speed: null,
        heading: 271.4,
      },
      {
        t: 1_796_560_001_004,
        lat: 89.999999,
        lon: 179.999999,
        alt: -12.34,
        accuracy: 3.2,
        speed: 0,
        heading: null,
      },
    ]
    const decoded = decodeSamples(encodeSamples(samples))
    expect(decoded).toHaveLength(samples.length)
    decoded.forEach((sample, index) => {
      const original = samples[index]
      if (original === undefined) throw new Error('length mismatch')
      expect(sample.t).toBe(Math.round(original.t))
      expect(Math.abs(sample.lat - original.lat)).toBeLessThanOrEqual(
        5e-7 + 1e-12
      )
      expect(Math.abs(sample.lon - original.lon)).toBeLessThanOrEqual(
        5e-7 + 1e-12
      )
      expect(sample.alt === null).toBe(original.alt === null)
      expect(
        Math.abs((sample.alt ?? 0) - (original.alt ?? 0))
      ).toBeLessThanOrEqual(0.05 + 1e-9)
      expect(
        Math.abs((sample.accuracy ?? 0) - (original.accuracy ?? 0))
      ).toBeLessThanOrEqual(0.05 + 1e-9)
      expect(
        Math.abs((sample.speed ?? 0) - (original.speed ?? 0))
      ).toBeLessThanOrEqual(0.005 + 1e-9)
      expect(sample.speed === null).toBe(original.speed === null)
      expect(sample.heading === null).toBe(original.heading === null)
    })
  })

  test('is compact', () => {
    const samples = homeOxxoBreakfast().samples
    expect(encodeSamples(samples).length / samples.length).toBeLessThan(20)
  })

  test('handles empty and unknown input', () => {
    expect(decodeSamples(encodeSamples([]))).toEqual([])
    expect(decodeSamples('garbage')).toEqual([])
  })
})
