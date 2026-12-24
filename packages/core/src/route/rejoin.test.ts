import { describe, expect, test } from 'bun:test'
import { at, path } from '../../fixtures/routes.ts'
import { type FollowState, initialFollow } from './follow.ts'
import { bearingDeg, routeLine } from './line.ts'
import type { GuidedRoute, RouteStep } from './navigate.ts'
import { type Detour, rejoinPoint, resumeOn, spliceRoute } from './rejoin.ts'

const step = (kind: RouteStep['kind'], alongM: number): RouteStep => ({
  kind,
  alongM,
  street: null,
  toward: null,
  exit: null,
})

const north: GuidedRoute = {
  line: routeLine(path([0, 0], [0, 3000], [0, 6000]), false),
  steps: [step('straight', 5000), step('arrive', 6000)],
  durationS: 600,
}

const lostAt = (east: number, nearestM: number): FollowState => ({
  ...initialFollow,
  phase: 'offRoute',
  alongM: nearestM,
  last: { t: 0, ...at([east, nearestM]) },
  back: {
    ...at([0, nearestM]),
    alongM: nearestM,
    distanceM: east,
    bearing: 270,
  },
})

const detour = (
  points: Detour['points'],
  steps: readonly RouteStep[] = []
): Detour => ({ points, steps, durationS: 100 })

describe('rejoinPoint', () => {
  test('aims ahead on the route, farther the farther the rider is', () => {
    expect(rejoinPoint(north, lostAt(100, 1000))?.alongM).toBeCloseTo(1300, 0)
    expect(rejoinPoint(north, lostAt(2000, 1000))?.alongM).toBeCloseTo(4000, 0)
    expect(rejoinPoint(north, lostAt(2000, 5500))?.alongM).toBeCloseTo(6000, 0)
  })

  test('never skips a stop the rider chose', () => {
    const route = { ...north, steps: [step('via', 1200), ...north.steps] }
    expect(rejoinPoint(route, lostAt(2000, 1000))?.alongM).toBe(1200)
  })

  test('needs to know where the route is', () => {
    expect(rejoinPoint(north, initialFollow)).toBeNull()
  })
})

describe('spliceRoute', () => {
  test('joins the detour with the rest of the route', () => {
    const route = spliceRoute(
      north,
      detour(path([500, 1000], [500, 2000], [0, 2000]), [
        step('left', 1000),
        step('arrive', 1500),
      ]),
      2000
    )
    expect(route.line.lengthM).toBeCloseTo(5500, -1)
    expect(route.steps.map((each) => each.kind)).toEqual([
      'left',
      'right',
      'straight',
      'arrive',
    ])
    expect(route.steps.map((each) => Math.round(each.alongM / 10))).toEqual([
      100, 150, 450, 550,
    ])
    expect(route.durationS).toBeCloseTo(500, 0)
  })

  test('cuts a detour that reaches the route ahead and rides it backwards', () => {
    const route = spliceRoute(
      north,
      detour(path([500, 3000], [0, 3000], [0, 2500], [0, 2000]), [
        step('left', 500),
        step('arrive', 1500),
      ]),
      2000
    )
    expect(route.line.lengthM).toBeCloseTo(3500, -1)
    expect(route.steps.map((each) => each.kind)).toEqual([
      'right',
      'straight',
      'arrive',
    ])
  })

  test('goes all the way to a stop and keeps it', () => {
    const route = spliceRoute(
      { ...north, steps: [step('via', 2000), ...north.steps] },
      detour(path([500, 3000], [0, 3000], [0, 2500], [0, 2000])),
      2000
    )
    expect(route.steps.map((each) => each.kind)).toEqual([
      'uTurn',
      'via',
      'straight',
      'arrive',
    ])
    expect(route.line.lengthM).toBeCloseTo(5500, -1)
  })

  test('ends well when the detour goes to the very end', () => {
    const route = spliceRoute(
      north,
      detour(path([500, 5500], [500, 6000], [0, 6000])),
      north.line.lengthM
    )
    expect(route.steps.map((each) => each.kind)).toEqual(['arrive'])
    expect(route.steps[0]?.alongM).toBeCloseTo(route.line.lengthM, 0)
  })
})

describe('resumeOn', () => {
  const line = routeLine(path([500, 1000], [500, 2000], [0, 2000]), false)

  test('starts from what the rider moved while asking', () => {
    const state = resumeOn(line, lostAt(505, 1200))
    expect(state).toMatchObject({ phase: 'onRoute', back: null })
    expect(state?.alongM).toBeCloseTo(200, 0)
  })

  test('refuses a detour the rider is no longer on', () => {
    expect(resumeOn(line, lostAt(800, 1200))).toBeNull()
  })

  test('keeps a sane geometry at the joint', () => {
    const route = spliceRoute(
      north,
      detour(path([500, 1000], [500, 2000], [0, 2000])),
      2000
    )
    const bearings = route.line.points
      .slice(1)
      .map((point, index) =>
        Math.round(bearingDeg(route.line.points[index] ?? point, point))
      )
    expect(bearings.at(-1) ?? 180).toBeLessThan(1)
  })
})
