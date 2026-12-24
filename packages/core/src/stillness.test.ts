import { describe, expect, test } from 'bun:test'
import { synthesizeRide } from '../fixtures/synth.ts'
import type { GpsSample } from './model.ts'
import { initialStillness, stepStillness, stillMs } from './stillness.ts'

const MINUTE = 60_000

const after = (samples: readonly GpsSample[]) =>
  samples.reduce(stepStillness, initialStillness)

const parked = (minutes: number) =>
  synthesizeRide([
    { kind: 'ride', distanceM: 3000, kmh: 50 },
    { kind: 'stop', seconds: minutes * 60, driftM: 15 },
  ])

describe('stillness', () => {
  test('counts from when the bike arrives, not from the start', () => {
    const trace = parked(60)
    const state = after(trace.samples)
    const arrivedAt = trace.truth.stops[0]?.from ?? 0
    expect(Math.abs((state.since ?? 0) - arrivedAt)).toBeLessThan(30_000)
    expect(stillMs(state)).toBeGreaterThan(59 * MINUTE)
  })

  test('starts over when the bike leaves', () => {
    const trace = synthesizeRide([
      { kind: 'ride', distanceM: 3000, kmh: 50 },
      { kind: 'stop', seconds: 50 * 60, driftM: 15 },
      { kind: 'ride', distanceM: 3000, kmh: 50 },
    ])
    expect(stillMs(after(trace.samples))).toBeLessThan(MINUTE)
  })

  test('a vague position indoors does not move it, time still counts', () => {
    const samples = parked(30).samples
    const last = samples.at(-1)
    if (last === undefined) throw new Error('no samples')
    const vague = {
      ...last,
      t: last.t + 30 * MINUTE,
      lat: last.lat + 0.01,
      accuracy: 800,
    }
    expect(stillMs(stepStillness(after(samples), vague))).toBeGreaterThan(
      59 * MINUTE
    )
  })

  test('nothing is still before the first position', () => {
    expect(stillMs(initialStillness)).toBe(0)
  })
})
