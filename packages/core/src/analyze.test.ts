import { describe, expect, test } from 'bun:test'
import {
  homeOxxoBreakfast,
  longRide,
  tunnel,
  urbanWithLights,
} from '../fixtures/scenarios.ts'
import { synthesizeRide } from '../fixtures/synth.ts'
import { analyzeRide, cropSamples } from './analyze.ts'
import { haversineM } from './geo.ts'

const within = (actual: number, expected: number, ratio: number) =>
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(expected * ratio)

describe('analyzeRide', () => {
  test('urban traffic lights pause the ride but are not stops', () => {
    const trace = urbanWithLights()
    const analysis = analyzeRide(trace.samples)
    expect(analysis.stops).toEqual([])
    expect(analysis.stats.stopCount).toBe(0)
    within(analysis.stats.distanceM, trace.truth.distanceM, 0.02)
    within(analysis.stats.movingS, trace.truth.movingS, 0.03)
    expect(analysis.stats.stoppedS).toBeGreaterThan(150)
  })

  for (const deviceSpeed of [true, false]) {
    test(`home, OXXO meetup and breakfast give two stops (device speed: ${deviceSpeed})`, () => {
      const trace = homeOxxoBreakfast({
        deviceSpeed,
        seed: deviceSpeed ? 7 : 3,
      })
      const analysis = analyzeRide(trace.samples)
      const expected = trace.truth.stops.filter(
        (stop) => stop.to - stop.from >= 120_000
      )
      const stats = analysis.stats
      expect(analysis.stops).toHaveLength(2)
      expect(stats.stopCount).toBe(2)
      analysis.stops.forEach((stop, index) => {
        const truth = expected[index]
        if (truth === undefined) throw new Error('missing truth stop')
        within(stop.durationS, (truth.to - truth.from) / 1000, 0.02)
        expect(Math.abs(stop.startedAt - truth.from)).toBeLessThan(15_000)
        expect(haversineM(stop, truth)).toBeLessThan(25)
      })
      expect(stats.elapsedS).toBe(trace.truth.elapsedS)
      within(stats.distanceM, trace.truth.distanceM, 0.02)
      within(stats.movingS, trace.truth.movingS, 0.02)
      within(stats.stoppedS, trace.truth.elapsedS - trace.truth.movingS, 0.02)
      within(
        stats.avgMovingKmh,
        (trace.truth.distanceM / trace.truth.movingS) * 3.6,
        0.03
      )
      within(
        stats.avgTotalKmh,
        (trace.truth.distanceM / trace.truth.elapsedS) * 3.6,
        0.02
      )
      within(stats.maxKmh, 80, 0.08)
      within(stats.elevationGainM, 640, 0.15)
      within(stats.elevationLossM, 640, 0.15)
      expect(stats.minAltM).not.toBeNull()
      expect(analysis.elevation.length).toBeLessThanOrEqual(300)
      expect(analysis.elevation.length).toBeGreaterThan(100)
      expect(
        analysis.segments.every((segment) => segment.kind === 'recorded')
      ).toBe(true)
    })
  }

  test('a tunnel without signal becomes a gap segment and keeps the distance', () => {
    const trace = tunnel()
    const analysis = analyzeRide(trace.samples)
    expect(analysis.segments.map((segment) => segment.kind)).toEqual([
      'recorded',
      'gap',
      'recorded',
    ])
    expect(analysis.segments[1]?.points).toHaveLength(2)
    within(analysis.stats.distanceM, trace.truth.distanceM, 0.02)
    within(analysis.stats.movingS, trace.truth.movingS, 0.02)
    expect(analysis.stops).toEqual([])
  })

  test('a false 300 km/h peak does not reach maxKmh', () => {
    const trace = urbanWithLights()
    const samples = trace.samples.map((sample, index) => {
      if (index === 100) return { ...sample, lat: sample.lat + 0.00075 }
      if (index === 200) return { ...sample, speed: 83.3 }
      if (index === 300) return { ...sample, speed: 55 }
      if (index === 400)
        return { ...sample, accuracy: 80, lon: sample.lon + 0.01 }
      return sample
    })
    const analysis = analyzeRide(samples)
    expect(analysis.stats.maxKmh).toBeLessThan(45)
    within(analysis.stats.distanceM, trace.truth.distanceM, 0.02)
  })

  test('duplicated and out-of-order timestamps are ignored', () => {
    const trace = tunnel()
    const noisy = trace.samples.flatMap((sample, index) =>
      index % 10 === 0
        ? [sample, sample, { ...sample, t: sample.t - 500 }]
        : [sample]
    )
    expect(analyzeRide(noisy).stats).toEqual(analyzeRide(trace.samples).stats)
  })

  test('manual pauses count as stopped time and long ones become stops', () => {
    const trace = synthesizeRide([
      { kind: 'ride', distanceM: 3000, kmh: 50 },
      { kind: 'stop', seconds: 300 },
      { kind: 'ride', distanceM: 3000, kmh: 50, turnDeg: 90 },
    ])
    const pause = trace.truth.stops[0]
    if (pause === undefined) throw new Error('missing stop')
    const recorded = trace.samples.filter(
      (sample) => sample.t < pause.from || sample.t > pause.to
    )
    const analysis = analyzeRide(recorded, {
      pauses: [{ from: pause.from, to: pause.to }],
    })
    expect(analysis.stops).toHaveLength(1)
    expect(analysis.stops[0]?.durationS).toBeGreaterThanOrEqual(300)
    expect(analysis.stops[0]?.durationS).toBeLessThan(315)
    within(analysis.stats.movingS, trace.truth.movingS, 0.03)
    within(analysis.stats.distanceM, trace.truth.distanceM, 0.02)
  })

  test('crop starts the ride at a stop', () => {
    const trace = homeOxxoBreakfast()
    const oxxo = trace.truth.stops[1]
    const last = trace.samples[trace.samples.length - 1]
    if (oxxo === undefined || last === undefined) throw new Error('bad fixture')
    const range = { from: Math.ceil(oxxo.from / 1000) * 1000, to: last.t }
    const analysis = analyzeRide(trace.samples, { crop: range })
    expect(cropSamples(trace.samples, range)[0]?.t).toBe(range.from)
    expect(analysis.stats.elapsedS).toBe((last.t - range.from) / 1000)
    expect(analysis.stops).toHaveLength(2)
    within(analysis.stats.distanceM, trace.truth.distanceM - 6500, 0.02)
  })

  test('empty input', () => {
    const analysis = analyzeRide([])
    expect(analysis.bounds).toBeNull()
    expect(analysis.segments).toEqual([])
    expect(analysis.stats.distanceM).toBe(0)
    expect(analysis.stats.minAltM).toBeNull()
  })

  test('bounds wrap every sample', () => {
    const trace = tunnel()
    const bounds = analyzeRide(trace.samples).bounds
    expect(bounds).not.toBeNull()
    for (const sample of trace.samples) {
      expect(sample.lat).toBeGreaterThanOrEqual(bounds?.minLat ?? Infinity)
      expect(sample.lon).toBeLessThanOrEqual(bounds?.maxLon ?? -Infinity)
    }
  })

  test('altitude is null without altitude data', () => {
    const stats = analyzeRide(tunnel({ startAltM: null }).samples).stats
    expect(stats.minAltM).toBeNull()
    expect(stats.maxAltM).toBeNull()
    expect(stats.elevationGainM).toBe(0)
  })

  test('four hours at 1 Hz take less than 150 ms', () => {
    const samples = longRide(4).samples.slice(0, 14_400)
    const padded = [
      ...samples,
      ...samples.map((sample) => ({ ...sample, t: sample.t + 14_400_000 })),
    ].slice(0, 14_400)
    analyzeRide(padded)
    const started = performance.now()
    const analysis = analyzeRide(padded)
    expect(performance.now() - started).toBeLessThan(150)
    expect(analysis.stats.distanceM).toBeGreaterThan(200_000)
  })
})
