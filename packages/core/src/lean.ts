import { analyzableSamples } from './analyze.ts'
import { bearingDeg, median, turnDeg } from './geo.ts'
import type { GpsSample, LeanAnalysis, PauseInterval } from './model.ts'
import {
  type AcceptedSample,
  advanceMotion,
  initialMotion,
  type Motion,
} from './motion.ts'
import { LEAN_TUNING } from './tuning.ts'

const GRAVITY = 9.80665
const RAD = Math.PI / 180

export const leanDeg = (speedMps: number, turnDegPerS: number) =>
  Math.atan((speedMps * turnDegPerS * RAD) / GRAVITY) / RAD

export const analyzeLean = (
  samples: readonly GpsSample[],
  options: { readonly crop?: PauseInterval | null | undefined } = {}
): LeanAnalysis | null => {
  const stretches = continuousRuns(
    acceptedSamples(analyzableSamples(samples, options.crop))
  ).flatMap(measuredStretches)
  const measured = stretches.flat()
  const measuredS = sum(measured.map((point) => point.seconds))
  if (measuredS < LEAN_TUNING.minMeasuredS) return null
  return {
    measuredS,
    maxLeftDeg: Math.max(0, ...stretches.map((run) => sustainedMax(run, -1))),
    maxRightDeg: Math.max(0, ...stretches.map((run) => sustainedMax(run, 1))),
    buckets: LEAN_TUNING.bucketsDeg.map((fromDeg, index) => {
      const toDeg = LEAN_TUNING.bucketsDeg[index + 1] ?? null
      const inside = measured.filter(
        (point) =>
          Math.abs(point.deg) >= fromDeg &&
          (toDeg === null || Math.abs(point.deg) < toDeg)
      )
      return {
        fromDeg,
        toDeg,
        leftS: sum(inside.map((point) => (point.deg < 0 ? point.seconds : 0))),
        rightS: sum(
          inside.map((point) => (point.deg >= 0 ? point.seconds : 0))
        ),
      }
    }),
  }
}

type LeanPoint = { readonly deg: number; readonly seconds: number }

const sum = (values: readonly number[]) =>
  values.reduce((total, value) => total + value, 0)

const acceptedSamples = (samples: readonly GpsSample[]) => {
  const state: { motion: Motion } = { motion: initialMotion }
  return samples.flatMap((sample) => {
    const next = advanceMotion(state.motion, sample)
    state.motion = next.motion
    return next.accepted === null ? [] : [next.accepted]
  })
}

const continuousRuns = (samples: readonly AcceptedSample[]) =>
  samples.reduce<AcceptedSample[][]>((runs, accepted) => {
    const connected =
      accepted.previous !== null &&
      accepted.sample.t - accepted.previous.t <= LEAN_TUNING.maxStepS * 1000
    const current = runs[runs.length - 1]
    if (connected && current !== undefined) current.push(accepted)
    else runs.push([accepted])
    return runs
  }, [])

const measuredStretches = (run: readonly AcceptedSample[]) => {
  const angles = run.map((_, index) => angleAt(run, index))
  return angles.reduce<LeanPoint[][]>(
    (stretches, angle, index) => {
      const previous = run[index - 1]
      const accepted = run[index]
      if (angle === null || previous === undefined || accepted === undefined) {
        stretches.push([])
        return stretches
      }
      const nearby = angles
        .slice(Math.max(0, index - 1), index + 2)
        .filter((value) => value !== null)
      stretches[stretches.length - 1]?.push({
        deg: median(nearby),
        seconds: (accepted.sample.t - previous.sample.t) / 1000,
      })
      return stretches
    },
    [[]]
  )
}

const angleAt = (run: readonly AcceptedSample[], index: number) => {
  const accepted = run[index]
  if (accepted === undefined || isSlow(accepted)) return null
  const turn = headingTurn(run, index) ?? pathTurn(run, index)
  if (turn === null || Math.abs(turn) > LEAN_TUNING.maxTurnDegPerS) return null
  const deg = leanDeg(accepted.smoothedMps, turn)
  return Math.abs(deg) > LEAN_TUNING.maxLeanDeg ? null : deg
}

const isSlow = (accepted: AcceptedSample) =>
  accepted.smoothedMps * 3.6 < LEAN_TUNING.minSpeedKmh

const headingTurn = (run: readonly AcceptedSample[], index: number) => {
  const before = run[index - 1]?.sample
  const here = run[index]?.sample
  const after = run[index + 1]?.sample
  if (
    before?.heading == null ||
    here?.heading == null ||
    after?.heading == null ||
    Math.abs(turnDeg(bearingDeg(before, after), here.heading)) >
      LEAN_TUNING.maxHeadingMismatchDeg
  )
    return null
  return turnDeg(before.heading, after.heading) / secondsBetween(before, after)
}

const pathTurn = (run: readonly AcceptedSample[], index: number) => {
  const before = run[index - LEAN_TUNING.pathWindow]?.sample
  const here = run[index]?.sample
  const after = run[index + LEAN_TUNING.pathWindow]?.sample
  if (before === undefined || here === undefined || after === undefined)
    return null
  const window = run.slice(
    index - LEAN_TUNING.pathWindow,
    index + LEAN_TUNING.pathWindow + 1
  )
  if (window.some(isSlow)) return null
  return (
    turnDeg(bearingDeg(before, here), bearingDeg(here, after)) /
    (secondsBetween(before, after) / 2)
  )
}

const secondsBetween = (a: GpsSample, b: GpsSample) => (b.t - a.t) / 1000

const sustainedMax = (points: readonly LeanPoint[], side: 1 | -1) =>
  points.reduce((best, _, index) => {
    const held = points.slice(index, index + LEAN_TUNING.sustainedSamples)
    if (held.length < LEAN_TUNING.sustainedSamples) return best
    return Math.max(best, Math.min(...held.map((point) => point.deg * side)))
  }, 0)
