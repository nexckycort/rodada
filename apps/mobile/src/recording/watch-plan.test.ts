import { describe, expect, test } from 'bun:test'
import type { GpsSample } from '@rodada/core'
import { initialWatch, watchStep } from './watch-plan'

const T0 = 1_700_000_000_000

const sample = (speed: number | null): GpsSample => ({
  t: T0,
  lat: 4.6,
  lon: -74.08,
  alt: null,
  accuracy: 5,
  speed,
  heading: null,
})

describe('watchStep', () => {
  test('arms both notices with the first point', () => {
    expect(watchStep(initialWatch, [sample(0)], T0)).toMatchObject({
      silent: true,
      still: true,
    })
  })

  test('does not reschedule on every point', () => {
    const armed = watchStep(initialWatch, [sample(12)], T0).state
    expect(watchStep(armed, [sample(12)], T0 + 5_000)).toMatchObject({
      silent: false,
      still: false,
    })
  })

  test('lets the forgotten-ride notice come closer while the bike is still', () => {
    const armed = watchStep(initialWatch, [sample(12)], T0).state
    const later = T0 + 20 * 60_000
    expect(watchStep(armed, [sample(0.3)], later)).toMatchObject({
      silent: true,
      still: false,
    })
    expect(watchStep(armed, [sample(9)], later).still).toBe(true)
  })
})
