import { describe, expect, test } from 'bun:test'
import type { GpsSample } from '@rodada/core'
import {
  addHit,
  addTrack,
  initialTracker,
  judgeHits,
  toAccelSamples,
} from './tracker'

const START = 1_800_000_000_000

const gps = (second: number, kmh: number): GpsSample => ({
  t: START + second * 1000,
  lat: 4.6 + (kmh > 0 ? second * 0.0001 : 0.001),
  lon: -74,
  alt: null,
  accuracy: 5,
  speed: kmh / 3.6,
  heading: null,
})

const hitAt = (at: number) =>
  Array.from({ length: 900 }, (_, index) => at - 4500 + index * 10).flatMap(
    (t) => {
      if (Math.abs(t - at) < 30) return [t, 6, 4, 4]
      return t < at ? [t, 0, 1, 0] : [t, 1, 0, 0]
    }
  )

const ride = (phoneClockAhead: number) => {
  const crashAt = START + 10_500 + phoneClockAhead
  const moving = Array.from({ length: 11 }, (_, second) => gps(second, 60))
  const still = Array.from({ length: 30 }, (_, second) => gps(second + 13, 0))
  const before = moving.reduce(
    (tracker, sample) =>
      addTrack(tracker, [sample], sample.t + phoneClockAhead + 200),
    initialTracker
  )
  return still.reduce(
    (tracker, sample) =>
      addTrack(tracker, [sample], sample.t + phoneClockAhead + 200),
    addHit(before, toAccelSamples(hitAt(crashAt)))
  )
}

describe('judgeHits', () => {
  test('raises a crash and forgets it so it rings only once', () => {
    const now = START + 60_000
    const first = judgeHits(ride(0), now)
    expect(first.decided.map((hit) => hit.verdict)).toEqual(['crash'])
    expect(judgeHits(first.tracker, now).decided).toEqual([])
  })

  test('still works when the clock of the phone is ten minutes off', () => {
    const ahead = 600_000
    const result = judgeHits(ride(ahead), START + ahead + 60_000)
    expect(result.decided.map((hit) => hit.verdict)).toEqual(['crash'])
  })

  test('keeps waiting while there is not enough stillness', () => {
    const tracker = addHit(
      addTrack(
        initialTracker,
        Array.from({ length: 11 }, (_, second) => gps(second, 60)),
        START + 10_000
      ),
      toAccelSamples(hitAt(START + 10_500))
    )
    const result = judgeHits(tracker, START + 15_000)
    expect(result.decided).toEqual([])
    expect(result.tracker.hits).toHaveLength(1)
  })
})

test('the track keeps only the last three minutes', () => {
  const samples = Array.from({ length: 1000 }, (_, second) => gps(second, 40))
  const tracker = addTrack(initialTracker, samples, START + 1_000_000)
  expect(tracker.track).toHaveLength(180)
})
