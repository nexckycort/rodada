import { describe, expect, test } from 'bun:test'
import { at, type Meters } from '../../fixtures/routes.ts'
import { chooseLoop, chooseRoute, type RouteCandidate } from './choose.ts'
import { routeCurves } from './curves.ts'
import { repeatedShare } from './overlap.ts'

const straight = (lengthM: number) =>
  Array.from({ length: lengthM / 50 + 1 }, (_, index) => at([index * 50, 0]))

const waves = (radiusM: number, bends: number, steps = 12) =>
  Array.from({ length: bends }, (_, bend) =>
    Array.from({ length: steps }, (__, step): Meters => {
      const angle = (Math.PI * step) / steps
      const side = bend % 2 === 0 ? 1 : -1
      return [
        bend * 2 * radiusM + radiusM * (1 - Math.cos(angle)),
        side * radiusM * Math.sin(angle),
      ]
    })
  )
    .flat()
    .map(at)

const grid = (blocks: number) =>
  Array.from({ length: blocks + 1 }, (_, index): Meters => [
    Math.ceil(index / 2) * 200,
    Math.floor(index / 2) * 200,
  ]).map(at)

const candidate = (changes: {
  score?: number
  durationS?: number
  distanceM?: number
  repeated?: number
  unwanted?: number
}): RouteCandidate => ({
  distanceM: changes.distanceM ?? 100_000,
  durationS: changes.durationS ?? 3600,
  curves: { score: changes.score ?? 10, bends: 0 },
  repeated: changes.repeated ?? 0,
  unwanted: changes.unwanted ?? 0,
})

describe('routeCurves', () => {
  test('scores a straight road, or no road, as zero', () => {
    expect(routeCurves(straight(5000))).toEqual({ score: 0, bends: 0 })
    expect(routeCurves([])).toEqual({ score: 0, bends: 0 })
    expect(routeCurves([at([0, 0])])).toEqual({ score: 0, bends: 0 })
  })

  test('scores tighter bends higher and counts each one', () => {
    const wide = routeCurves(waves(150, 10))
    const tight = routeCurves(waves(40, 10))

    expect(wide.bends).toBe(10)
    expect(tight.bends).toBe(10)
    expect(wide.score).toBeGreaterThan(50)
    expect(tight.score).toBeGreaterThan(wide.score)
  })

  test('does not mistake a sweeping highway for a curvy road', () => {
    expect(routeCurves(waves(900, 6, 90)).score).toBe(0)
  })

  test('ignores the corners where the rider changes streets', () => {
    const corners = Array.from({ length: 20 }, (_, index) => index * 200)

    expect(routeCurves(grid(20)).score).toBeGreaterThan(20)
    expect(routeCurves(grid(20), corners)).toEqual({ score: 0, bends: 0 })
  })

  test('does not count a U-turn as a curve', () => {
    const outAndBack = [...straight(2000), ...straight(2000).toReversed()]
    expect(routeCurves(outAndBack)).toEqual({ score: 0, bends: 0 })
  })
})

describe('repeatedShare', () => {
  test('is near half when the way back is the same road', () => {
    const outAndBack = [...straight(5000), ...straight(5000).toReversed()]
    expect(repeatedShare(outAndBack)).toBeCloseTo(0.48, 1)
  })

  test('is zero on a loop and on a winding road', () => {
    const square = [
      [0, 0],
      [3000, 0],
      [3000, 3000],
      [0, 3000],
    ] as const satisfies readonly Meters[]
    expect(repeatedShare([...square.map(at), at([0, 100])])).toBe(0)
    expect(repeatedShare(waves(150, 10))).toBe(0)
    expect(repeatedShare([])).toBe(0)
  })
})

describe('chooseRoute', () => {
  const direct = candidate({ score: 15 })

  test('takes the fastest when curves do not matter', () => {
    const curvy = candidate({ score: 90, durationS: 3700 })
    expect(chooseRoute([curvy, direct], 'direct')).toBe(direct)
  })

  test('takes the curvy road when the detour is worth it', () => {
    const curvy = candidate({ score: 60, durationS: 6000 })
    expect(chooseRoute([direct, curvy], 'curvy')).toBe(curvy)
  })

  test('keeps the direct road when it is already as curvy', () => {
    const mountain = candidate({ score: 61 })
    const longer = candidate({ score: 63, durationS: 5000 })
    expect(chooseRoute([mountain, longer], 'curvy')).toBe(mountain)
  })

  test('refuses an absurd detour, further away for very curvy', () => {
    const endless = candidate({ score: 90, durationS: 3600 * 2.4 })
    expect(chooseRoute([direct, endless], 'curvy')).toBe(direct)
    expect(chooseRoute([direct, endless], 'veryCurvy')).toBe(endless)
  })

  test('prefers a way back over new roads', () => {
    const same = candidate({ repeated: 0.5 })
    const other = candidate({ repeated: 0.1, durationS: 4000 })
    expect(chooseRoute([same, other], 'curvy')).toBe(other)
  })

  test('has nothing to choose without candidates', () => {
    expect(chooseRoute([], 'curvy')).toBeNull()
  })
})

describe('chooseLoop', () => {
  test('stays close to the distance the rider asked for', () => {
    const near = candidate({ distanceM: 105_000 })
    const far = candidate({ distanceM: 190_000, score: 60 })
    expect(chooseLoop([far, near], 100_000, 'curvy')).toBe(near)
  })

  test('leaves out the roads the rider wanted to avoid', () => {
    const gravel = candidate({ score: 60, unwanted: 0.3 })
    const paved = candidate({ score: 30 })
    expect(chooseLoop([gravel, paved], 100_000, 'curvy')).toBe(paved)
  })

  test('breaks ties with curves and without repeating roads', () => {
    const plain = candidate({ score: 5 })
    const curvy = candidate({ score: 60 })
    const repeated = candidate({ score: 60, repeated: 0.4 })
    expect(chooseLoop([plain, repeated, curvy], 100_000, 'curvy')).toBe(curvy)
  })
})
