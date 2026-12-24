import { describe, expect, test } from 'bun:test'
import { at, type Meters, path, rideAlong } from '../../fixtures/routes.ts'
import type { GpsSample, LatLon } from '../model.ts'
import {
  type FollowEvent,
  type FollowState,
  initialFollow,
  remainingM,
  stepFollow,
} from './follow.ts'
import { type RouteLine, routeLine } from './line.ts'

const follow = (
  line: RouteLine,
  samples: readonly GpsSample[],
  start: FollowState = initialFollow
) =>
  samples.reduce<{
    state: FollowState
    events: FollowEvent[]
    trail: number[]
  }>(
    (run, sample) => {
      const step = stepFollow(line, run.state, sample)
      return {
        state: step.state,
        events: step.event ? [...run.events, step.event] : run.events,
        trail: [...run.trail, step.state.alongM],
      }
    },
    { state: start, events: [], trail: [] }
  )

const ride = (points: readonly LatLon[], from?: GpsSample) =>
  rideAlong(points, { from })

const straight = path([0, 0], [0, 2000], [1500, 3000], [1500, 6000])

const isRising = (trail: readonly number[], slackM = 25) =>
  trail.every((alongM, index) => alongM >= (trail[index - 1] ?? 0) - slackM)

describe('stepFollow', () => {
  test('joins, advances without going back and arrives once', () => {
    const line = routeLine(straight, false)
    const run = follow(line, ride(straight))
    expect(run.events).toEqual(['joined', 'arrived'])
    expect(isRising(run.trail)).toBe(true)
    expect(remainingM(line, run.state)).toBe(0)
  })

  test('says how far and where the route is before reaching it', () => {
    const line = routeLine(straight, false)
    const run = follow(line, ride(path([-1000, 1000], [-500, 1000])))
    expect(run.state.phase).toBe('approaching')
    expect(run.state.back?.distanceM).toBeCloseTo(510, -2)
    expect(run.state.back?.bearing).toBeCloseTo(90, -1)
    expect(remainingM(line, run.state)).toBeCloseTo(line.lengthM, 5)
  })

  test('goes out and back on the same road without skipping the return', () => {
    const road = path([0, 0], [0, 4000], [0, 0])
    const line = routeLine(road, false)
    const run = follow(line, ride(road))
    expect(run.events).toEqual(['joined', 'arrived'])
    expect(isRising(run.trail)).toBe(true)
    const halfway = run.trail[Math.floor(run.trail.length / 4)] ?? 0
    expect(halfway).toBeCloseTo(2000, -2)
  })

  test('goes out and back without a compass', () => {
    const road = path([0, 0], [0, 4000], [0, 0])
    const run = follow(
      routeLine(road, false),
      rideAlong(road, { compass: false })
    )
    expect(run.events).toEqual(['joined', 'arrived'])
  })

  test('takes the return leg when turning around before the far end', () => {
    const line = routeLine(path([0, 0], [0, 4000], [0, 0]), false)
    const run = follow(line, ride(path([0, 0], [0, 2500], [0, 1000])))
    expect(run.events).toEqual(['joined'])
    expect(run.state.alongM).toBeCloseTo(7000, -2)
  })

  test('keeps its place where the route crosses itself', () => {
    const eight = path([0, 0], [2000, 2000], [2000, 0], [0, 2000])
    const line = routeLine(eight, false)
    const run = follow(line, ride(eight))
    expect(run.events).toEqual(['joined', 'arrived'])
    expect(isRising(run.trail)).toBe(true)
    const steps = run.trail.map(
      (alongM, index) => alongM - (run.trail[index - 1] ?? alongM)
    )
    expect(Math.max(...steps)).toBeLessThan(80)
  })

  test('does not arrive when a circuit starts at its own finish', () => {
    const circuit = path([0, 0], [0, 1000], [1000, 1000], [1000, 0], [0, 0])
    const line = routeLine(circuit, false)
    const samples = ride(circuit)
    const start = follow(line, samples.slice(0, 20))
    expect(start.events).toEqual(['joined'])
    expect(remainingM(line, start.state)).toBeGreaterThan(3600)
    expect(follow(line, samples).events).toEqual(['joined', 'arrived'])
  })

  test('warns once when leaving, guides forward and tells when back', () => {
    const line = routeLine(path([0, 0], [0, 6000]), false)
    const detour = ride(
      path([0, 0], [0, 2000], [600, 2000], [600, 3500], [0, 3500], [0, 6000])
    )
    const away = follow(line, detour.slice(0, 230))
    expect(away.events).toEqual(['joined', 'left'])
    expect(away.state.phase).toBe('offRoute')
    expect(away.state.back?.distanceM).toBeCloseTo(600, -2)
    expect(away.state.back?.alongM).toBeGreaterThan(2300)
    expect(follow(line, detour).events).toEqual([
      'joined',
      'left',
      'returned',
      'arrived',
    ])
  })

  test('stays quiet with poor GPS, stray points and a parallel lane', () => {
    const line = routeLine(path([0, 0], [0, 8000]), false)
    const noisy = rideAlong(path([20, 0], [20, 8000]), {
      noiseM: 12,
      accuracy: 28,
    }).map((sample, index) =>
      index % 40 === 20 ? { ...sample, ...at([180, 2000]) } : sample
    )
    expect(follow(line, noisy).events).toEqual(['joined', 'arrived'])
  })

  test('ignores positions too imprecise to judge', () => {
    const line = routeLine(path([0, 0], [0, 5000]), false)
    const start = follow(line, ride(path([0, 0], [0, 1000])))
    const last = ride(path([0, 0], [0, 1000])).at(-1)
    const lost = rideAlong(path([900, 1000], [900, 3000]), {
      accuracy: 400,
      from: last,
    })
    expect(follow(line, lost, start.state).events).toEqual([])
  })

  test('does not nag when crossing the route while off it', () => {
    const line = routeLine(path([0, 0], [0, 6000]), false)
    const run = follow(
      line,
      ride(path([0, 0], [0, 1500], [700, 1500], [700, 2500], [-900, 2500]))
    )
    expect(run.events).toEqual(['joined', 'left'])
  })

  test('picks up further on after a tunnel or a closed app', () => {
    const line = routeLine(path([0, 0], [0, 9000]), false)
    const samples = ride(path([0, 0], [0, 9000]))
    const run = follow(line, [...samples.slice(0, 100), ...samples.slice(400)])
    expect(run.events).toEqual(['joined', 'arrived'])
  })

  test('tells once when riding against the route', () => {
    const line = routeLine(path([0, 0], [0, 6000]), false)
    const run = follow(line, ride(path([0, 3000], [0, 1000])))
    expect(run.events).toEqual(['joined', 'wrongWay'])
    expect(run.state.wrongWay).toBe(true)
    expect(run.state.alongM).toBeCloseTo(1000, -2)
  })

  test('a parked bike never leaves nor turns around', () => {
    const line = routeLine(path([0, 0], [0, 6000]), false)
    const moving = ride(path([0, 0], [0, 2000]))
    const parked = Array.from({ length: 1800 }, (_, index): GpsSample => {
      const drift: Meters = [
        18 * Math.sin(index / 40),
        1980 + 18 * Math.cos(index / 55),
      ]
      return {
        ...at(drift),
        t: (moving.at(-1)?.t ?? 0) + (index + 1) * 1000,
        alt: null,
        accuracy: 15,
        speed: 0.3,
        heading: null,
      }
    })
    expect(follow(line, [...moving, ...parked]).events).toEqual(['joined'])
  })

  test('a list of far points guides without leaving alarms', () => {
    const line = routeLine(path([0, 0], [5000, 5000], [0, 10_000]), true)
    const run = follow(
      line,
      ride(path([0, 0], [4000, 2000], [5000, 5000], [1000, 7000], [0, 10_000]))
    )
    expect(run.events).toEqual(['joined', 'arrived'])
  })
})
