import { describe, expect, test } from 'bun:test'
import {
  buildReplay,
  type GpsSample,
  groundTransform,
  mercator,
  projectGround,
  type Replay,
} from '@rodada/core'
import {
  MAX_TILES,
  planGround,
  tileCenter,
  tilesToDraw,
  VIDEO,
} from './ground-tiles'

const T0 = 1_700_000_000_000

const winding = (minutes: number): GpsSample[] =>
  Array.from({ length: minutes * 60 }, (_, index) => ({
    t: T0 + index * 1000,
    lat: 4.6 + index * 0.00015,
    lon: -74.08 + Math.sin(index / 400) * 0.03,
    alt: null,
    accuracy: 5,
    speed: 17,
    heading: 0,
  }))

const replayOf = (minutes: number) => {
  const replay = buildReplay({
    samples: winding(minutes),
    pauses: [],
    stops: [],
  })
  if (!replay) throw new Error('expected a replay')
  return replay
}

const CORNERS = [
  [0, 0],
  [0.5, 0],
  [1, 0],
  [0, 0.5],
  [1, 0.5],
  [0, 1],
  [1, 1],
] as const

const uncovered = (replay: Replay) => {
  const plan = planGround(replay)
  return replay.frames
    .filter((_, index) => index % 40 === 0)
    .filter((frame) => frame.phase === 'ride' || frame.phase === 'stop')
    .flatMap((frame) => {
      const transform = groundTransform(frame.camera, VIDEO)
      const inside = tilesToDraw(plan.tiles, frame.camera)
      return CORNERS.filter(([right, down]) => {
        const target = { x: right * VIDEO.width, y: down * VIDEO.height }
        return !inside.some((tile) => coversPoint(transform, tile, target))
      })
    })
}

const coversPoint = (
  transform: ReturnType<typeof groundTransform>,
  tile: { x: number; y: number; span: number },
  target: { x: number; y: number }
) => {
  const corners = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ].map(([right = 0, down = 0]) =>
    projectGround(transform, {
      x: tile.x + tile.span * right,
      y: tile.y + tile.span * down,
    })
  )
  if (corners.some((corner) => corner === null)) return true
  const sides = corners.map((corner, index) => {
    const next = corners[(index + 1) % 4]
    if (!corner || !next) return 0
    return (
      (next.x - corner.x) * (target.y - corner.y) -
      (next.y - corner.y) * (target.x - corner.x)
    )
  })
  return (
    sides.every((side) => side >= -1e-6) || sides.every((side) => side <= 1e-6)
  )
}

describe('planGround', () => {
  for (const minutes of [10, 720]) {
    test(`${minutes} min: few images cover every frame`, () => {
      const replay = replayOf(minutes)
      const plan = planGround(replay)
      expect(plan.tiles.length).toBeLessThan(MAX_TILES)
      expect(uncovered(replay)).toEqual([])
    })
  }
})

test('tileCenter undoes the projection', () => {
  const center = mercator({ lat: 4.65, lon: -74.08 })
  const [lon, lat] = tileCenter({
    id: 'a',
    x: center.x - 0.01,
    y: center.y - 0.01,
    span: 0.02,
  })
  expect(lon).toBeCloseTo(-74.08)
  expect(lat).toBeCloseTo(4.65)
})
