import { describe, expect, test } from 'bun:test'
import {
  homeOxxoBreakfast,
  longRide,
  tunnel,
} from '../../fixtures/scenarios.ts'
import { synthesizeRide } from '../../fixtures/synth.ts'
import { analyzeRide } from '../analyze.ts'
import { haversineM } from '../geo.ts'
import type { GpsSample, Stop } from '../model.ts'
import { shortestTurn } from './camera.ts'
import { buildReplay, type Replay, replayAt } from './replay.ts'
import { REPLAY_FPS } from './tuning.ts'

const stopsOf = (samples: readonly GpsSample[], photosEach = 0): Stop[] =>
  analyzeRide(samples).stops.map((stop, index) => ({
    ...stop,
    id: `stop-${index}`,
    kind: null,
    placeName: null,
    note: null,
    expense: null,
    fuel: null,
    photos: Array.from({ length: photosEach }, (_, photo) => ({
      id: `${index}-${photo}`,
      uri: 'file:///photo.jpg',
      remoteUrl: null,
    })),
  }))

const replayOf = (samples: readonly GpsSample[], photosEach = 0) => {
  const replay = buildReplay({
    samples,
    pauses: [],
    stops: stopsOf(samples, photosEach),
  })
  if (!replay) throw new Error('expected a replay')
  return replay
}

const steps = (replay: Replay) =>
  replay.frames.slice(1).map((frame, index) => {
    const previous = replay.frames[index] ?? frame
    return {
      riding: frame.phase === 'ride' || frame.phase === 'stop',
      moved:
        haversineM(previous.camera.center, frame.camera.center) /
        Math.min(previous.camera.acrossM, frame.camera.acrossM),
      turned: Math.abs(
        shortestTurn(previous.camera.heading, frame.camera.heading)
      ),
      distance: frame.distanceM - previous.distanceM,
      advanced: frame.reach - previous.reach,
    }
  })

const perSecond = (values: readonly number[]) =>
  Math.max(...values) * REPLAY_FPS

const tenMinutes = () =>
  synthesizeRide([
    { kind: 'ride', distanceM: 2500, kmh: 40 },
    { kind: 'stop', seconds: 30, driftM: 3 },
    { kind: 'ride', distanceM: 3000, kmh: 45, turnDeg: 90 },
  ]).samples

const hairpins = () =>
  synthesizeRide(
    Array.from({ length: 40 }, (_, index) => ({
      kind: 'ride' as const,
      distanceM: 180,
      kmh: 35,
      turnDeg: index % 2 === 0 ? 170 : -170,
    }))
  ).samples

const rides = [
  ['ten minutes', tenMinutes],
  ['breakfast with two stops', () => homeOxxoBreakfast().samples],
  ['twelve hours', () => longRide(12).samples],
  ['a mountain of hairpins', hairpins],
] as const

describe('buildReplay', () => {
  for (const [name, samples] of rides) {
    test(`${name}: lasts 15 to 60 s and moves just as smoothly`, () => {
      const replay = replayOf(samples(), 1)
      expect(replay.durationS).toBeGreaterThanOrEqual(15)
      expect(replay.durationS).toBeLessThanOrEqual(60)
      expect(replay.path.length).toBeLessThanOrEqual(1200)
      const moves = steps(replay)
      const riding = moves.filter((step) => step.riding)
      expect(perSecond(riding.map((step) => step.moved))).toBeLessThan(0.45)
      expect(perSecond(riding.map((step) => step.turned))).toBeLessThan(75)
      expect(perSecond(moves.map((step) => step.moved))).toBeLessThan(1)
      expect(perSecond(moves.map((step) => step.turned))).toBeLessThan(130)
      expect(Math.min(...moves.map((step) => step.advanced))).toBeGreaterThan(
        -1e-9
      )
      expect(Math.min(...moves.map((step) => step.distance))).toBeGreaterThan(
        -1e-6
      )
    })
  }

  test('starts and ends with the whole route seen from above', () => {
    const replay = replayOf(homeOxxoBreakfast().samples)
    const first = replayAt(replay, 0)
    const last = replayAt(replay, replay.durationS)
    expect(first.phase).toBe('intro')
    expect(last.phase).toBe('outro')
    for (const frame of [first, last]) {
      expect(frame.camera.pitch).toBeCloseTo(0)
      expect(frame.camera.acrossM).toBeCloseTo(replay.overview.acrossM)
      expect(shortestTurn(0, frame.camera.heading)).toBeCloseTo(0)
    }
    expect(first.reach).toBe(0)
    expect(last.reach).toBeCloseTo(replay.path.length - 1)
  })

  test('counts the distance of the summary', () => {
    const samples = homeOxxoBreakfast().samples
    const replay = replayOf(samples)
    expect(replayAt(replay, replay.durationS).distanceM).toBeCloseTo(
      analyzeRide(samples).stats.distanceM,
      0
    )
  })

  test('waits at each stop, longer when it has a photo', () => {
    const samples = homeOxxoBreakfast().samples
    const stops = stopsOf(samples)
    const plain = replayOf(samples)
    const withPhotos = replayOf(samples, 1)
    expect(plain.stops.map((stop) => stop.id)).toEqual(['stop-0', 'stop-1'])
    plain.stops.forEach((stop, index) => {
      const place = stops[index]
      if (!place) throw new Error('missing stop')
      const frame = replayAt(plain, stop.startS + stop.holdS / 2)
      expect(frame.phase).toBe('stop')
      expect(frame.stopId).toBe(stop.id)
      expect(frame.kmh).toBe(0)
      expect(haversineM(frame.point, place)).toBeLessThan(60)
    })
    expect(withPhotos.stops[0]?.holdS).toBeGreaterThan(
      plain.stops[0]?.holdS ?? Infinity
    )
  })

  test('keeps the stops with photos when there is no time for all', () => {
    const samples = longRide(12).samples
    const stops = stopsOf(samples).map((stop, index) =>
      index === 7
        ? { ...stop, photos: stopsOf(samples, 1)[7]?.photos ?? [] }
        : stop
    )
    const replay = buildReplay({ samples, pauses: [], stops })
    expect(stops.length).toBeGreaterThan(replay?.stops.length ?? Infinity)
    expect(replay?.stops.map((stop) => stop.id)).toContain('stop-7')
  })

  test('crosses a tunnel without inventing a speed', () => {
    const replay = replayOf(tunnel().samples)
    const inside = replay.frames.filter(
      (frame) => replay.path[Math.ceil(frame.reach)]?.gap
    )
    expect(inside.length).toBeGreaterThan(0)
    expect(
      inside
        .filter((frame) => frame.phase === 'ride')
        .every((frame) => frame.kmh === null)
    ).toBe(true)
  })

  test('has nothing to show when the ride never left', () => {
    expect(buildReplay({ samples: [], pauses: [], stops: [] })).toBeNull()
    const still = synthesizeRide([{ kind: 'stop', seconds: 300, driftM: 3 }])
    expect(
      buildReplay({ samples: still.samples, pauses: [], stops: [] })
    ).toBeNull()
  })
})
