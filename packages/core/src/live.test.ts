import { describe, expect, test } from 'bun:test'
import { homeOxxoBreakfast, urbanWithLights } from '../fixtures/scenarios.ts'
import { synthesizeRide } from '../fixtures/synth.ts'
import { analyzeRide } from './analyze.ts'
import {
  initialAutoPause,
  initialLive,
  liveStats,
  stepAutoPause,
  stepLive,
} from './live.ts'
import type { GpsSample, RecorderPhase } from './model.ts'

const record = (samples: readonly GpsSample[]) =>
  samples.reduce(
    (acc, sample) => {
      const step = stepAutoPause(acc.autoPause, sample)
      return {
        autoPause: step.state,
        live: stepLive(acc.live, sample, step.phase),
        phases: [...acc.phases, step.phase],
        changes: acc.changes + (step.changed ? 1 : 0),
      }
    },
    {
      autoPause: initialAutoPause(),
      live: initialLive(samples[0]?.t ?? 0),
      phases: [] as RecorderPhase[],
      changes: 0,
    }
  )

const within = (actual: number, expected: number, ratio: number) =>
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(expected * ratio)

describe('live recording', () => {
  for (const deviceSpeed of [true, false]) {
    test(`agrees with analyzeRide (device speed: ${deviceSpeed})`, () => {
      const trace = homeOxxoBreakfast({ deviceSpeed })
      const last = trace.samples[trace.samples.length - 1]
      const live = liveStats(record(trace.samples).live, last?.t ?? 0)
      const analysis = analyzeRide(trace.samples).stats
      within(live.distanceM, analysis.distanceM, 0.02)
      within(live.movingS, analysis.movingS, 0.04)
      within(live.maxKmh, analysis.maxKmh, 0.02)
      within(live.avgMovingKmh, analysis.avgMovingKmh, 0.04)
      expect(live.elapsedS).toBe(analysis.elapsedS)
    })
  }

  test('pauses at every traffic light and resumes after it', () => {
    const recording = record(urbanWithLights().samples)
    expect(recording.changes).toBe(10)
    expect(recording.phases[recording.phases.length - 1]).toBe('moving')
  })

  test('stays paused while the GPS drifts around a parked bike', () => {
    const trace = synthesizeRide([{ kind: 'stop', seconds: 900, driftM: 15 }], {
      deviceSpeed: false,
      noiseM: 4,
    })
    const recording = record(trace.samples)
    expect(recording.changes).toBe(1)
    expect(recording.phases.indexOf('autoPaused')).toBeLessThan(25)
    const settled = record(trace.samples.slice(0, 30)).live.distanceM
    expect(recording.live.distanceM).toBe(settled)
  })

  test('manual pause stops counting and current speed drops to zero', () => {
    const trace = urbanWithLights()
    const live = trace.samples
      .slice(0, 60)
      .reduce(
        (state, sample) => stepLive(state, sample, 'paused'),
        initialLive(trace.samples[0]?.t ?? 0)
      )
    const stats = liveStats(live, (trace.samples[0]?.t ?? 0) + 60_000)
    expect(stats.distanceM).toBe(0)
    expect(stats.movingS).toBe(0)
    expect(stats.currentKmh).toBe(0)
    expect(stats.elapsedS).toBe(60)
  })

  test('current speed follows the bike', () => {
    const trace = synthesizeRide([{ kind: 'ride', distanceM: 2000, kmh: 50 }])
    const recording = record(trace.samples.slice(0, 60))
    within(liveStats(recording.live, 0).currentKmh, 50, 0.05)
  })
})
