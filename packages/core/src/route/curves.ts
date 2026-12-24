import type { LatLon } from '../model.ts'
import { angleBetween, bearingDeg, pointAt, routeLine } from './line.ts'
import { CURVE_TUNING } from './tuning.ts'

export type RouteCurves = {
  readonly score: number
  readonly bends: number
}

export const routeCurves = (
  points: readonly LatLon[],
  junctionsM: readonly number[] = []
): RouteCurves => {
  const line = routeLine(points, false)
  const spaced = Array.from(
    { length: Math.floor(line.lengthM / CURVE_TUNING.stepM) + 1 },
    (_, index) => pointAt(line, index * CURVE_TUNING.stepM)
  ).filter((point) => point !== null)
  const atJunction = new Set(
    junctionsM.flatMap((alongM) => {
      const center = Math.round(alongM / CURVE_TUNING.stepM)
      return Array.from(
        { length: 2 * CURVE_TUNING.junctionSteps + 1 },
        (_, index) => center - CURVE_TUNING.junctionSteps + index
      )
    })
  )
  const turns = spaced.map((point, index) =>
    atJunction.has(index)
      ? 0
      : turnAt(
          spaced[index - CURVE_TUNING.chordSteps],
          point,
          spaced[index + CURVE_TUNING.chordSteps]
        )
  )
  const curvedM = turns.reduce(
    (sum, turn) => sum + CURVE_TUNING.stepM * weightOf(turn),
    0
  )
  return {
    score:
      line.lengthM === 0
        ? 0
        : Math.min(
            100,
            Math.round(
              (100 * curvedM) / (line.lengthM * CURVE_TUNING.fullShare)
            )
          ),
    bends: countBends(turns),
  }
}

const turnAt = (
  before: LatLon | undefined,
  point: LatLon,
  after: LatLon | undefined
) => {
  if (before === undefined || after === undefined) return 0
  const entry = bearingDeg(before, point)
  const exit = bearingDeg(point, after)
  const turn = angleBetween(entry, exit)
  if (turn > CURVE_TUNING.uTurnDeg) return 0
  return (exit - entry + 360) % 360 < 180 ? turn : -turn
}

const weightOf = (turn: number) =>
  CURVE_TUNING.weights.find(({ fromDeg }) => Math.abs(turn) >= fromDeg)
    ?.weight ?? 0

const countBends = (turns: readonly number[]) => {
  const bends = { count: 0, side: 0, turnedDeg: 0 }
  turns.forEach((turn) => {
    const side = weightOf(turn) === 0 ? 0 : Math.sign(turn)
    if (side !== bends.side) {
      bends.side = side
      bends.turnedDeg = 0
    }
    if (side === 0) return
    const before = bends.turnedDeg
    bends.turnedDeg += Math.abs(turn) / CURVE_TUNING.chordSteps
    if (
      before < CURVE_TUNING.bendDeg &&
      bends.turnedDeg >= CURVE_TUNING.bendDeg
    )
      bends.count += 1
  })
  return bends.count
}
