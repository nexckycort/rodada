import type { measureRide } from '../analyze.ts'
import { haversineM } from '../geo.ts'
import type { GpsSample, LatLon } from '../model.ts'
import { isGap } from '../segments.ts'
import { RIDE_TUNING } from '../tuning.ts'
import { REPLAY_TUNING } from './tuning.ts'

export type ReplayPoint = LatLon & {
  readonly gap: boolean
  readonly distanceM: number
  readonly movingS: number
}

type Knot = ReplayPoint & { readonly t: number; readonly at: number }

export const buildPath = (ride: ReturnType<typeof measureRide>) => {
  const knots = weigh(movingEdges(ride))
  const lengthM = knots.at(-1)?.at ?? 0
  if (lengthM < REPLAY_TUNING.minLengthM) return null
  const count = Math.min(
    REPLAY_TUNING.maxPoints,
    Math.ceil(lengthM / REPLAY_TUNING.pointStepM) + 1
  )
  const stepM = lengthM / (count - 1)
  return {
    lengthM,
    stepM,
    points: smooth(resample(knots, count, stepM)),
    positionAt: (t: number) =>
      knots[knots.findLastIndex((knot) => knot.t <= t)]?.at ?? 0,
  }
}

type Edge = {
  readonly sample: GpsSample
  readonly lengthM: number
  readonly gap: boolean
  readonly distanceM: number
  readonly movingS: number
}

const movingEdges = ({ accepted, track }: ReturnType<typeof measureRide>) =>
  accepted.reduce<Edge[]>((edges, sample, index) => {
    if (track.stoppedSamples[index]) return edges
    const kept = edges.at(-1)?.sample
    const previous = accepted[index - 1]
    const lengthM = kept ? haversineM(kept, sample) : 0
    edges.push({
      sample,
      lengthM,
      gap:
        lengthM > RIDE_TUNING.gapM ||
        (previous !== undefined &&
          previous === kept &&
          isGap(previous, sample)),
      distanceM: track.distances[index] ?? 0,
      movingS: track.movingTimes[index] ?? 0,
    })
    return edges
  }, [])

const weigh = (edges: readonly Edge[]) => {
  const recordedM = edges.reduce(
    (sum, edge) => sum + (edge.gap ? 0 : edge.lengthM),
    0
  )
  const gapLimitM = Math.max(
    recordedM * REPLAY_TUNING.gapShare,
    REPLAY_TUNING.minGapWeightM
  )
  const total = { at: 0 }
  return edges.map((edge): Knot => {
    total.at += edge.gap ? Math.min(edge.lengthM, gapLimitM) : edge.lengthM
    return {
      lat: edge.sample.lat,
      lon: edge.sample.lon,
      t: edge.sample.t,
      gap: edge.gap,
      distanceM: edge.distanceM,
      movingS: edge.movingS,
      at: total.at,
    }
  })
}

const resample = (knots: readonly Knot[], count: number, stepM: number) => {
  const cursor = { index: 1 }
  return Array.from({ length: count }, (_, index): ReplayPoint => {
    const at = index * stepM
    while (
      cursor.index < knots.length - 1 &&
      (knots[cursor.index]?.at ?? Infinity) < at
    )
      cursor.index++
    const from = knots[cursor.index - 1]
    const to = knots[cursor.index]
    if (!from || !to) throw new Error('A replay path needs two points')
    const share =
      to.at > from.at
        ? Math.max(0, Math.min(1, (at - from.at) / (to.at - from.at)))
        : 1
    return {
      lat: lerp(from.lat, to.lat, share),
      lon: lerp(from.lon, to.lon, share),
      distanceM: lerp(from.distanceM, to.distanceM, share),
      movingS: lerp(from.movingS, to.movingS, share),
      gap: to.gap,
    }
  })
}

const KERNEL = [1, 2, 3, 2, 1] as const

const smooth = (points: readonly ReplayPoint[]) =>
  points.map((point, index) => {
    const reach = Math.min(2, index, points.length - 1 - index)
    const near = KERNEL.flatMap((weight, slot) => {
      const neighbor = points[index + slot - 2]
      return neighbor && Math.abs(slot - 2) <= reach
        ? [{ weight, neighbor }]
        : []
    })
    const weights = near.reduce((sum, item) => sum + item.weight, 0)
    const mean = (pick: (point: ReplayPoint) => number) =>
      near.reduce((sum, item) => sum + item.weight * pick(item.neighbor), 0) /
      weights
    return {
      ...point,
      lat: mean((item) => item.lat),
      lon: mean((item) => item.lon),
    }
  })

export const pathAt = (points: readonly ReplayPoint[], position: number) => {
  const index = Math.max(0, Math.min(points.length - 1, position))
  const from = points[Math.floor(index)]
  const to = points[Math.ceil(index)]
  if (!from || !to) throw new Error('A replay path needs two points')
  const share = index - Math.floor(index)
  return {
    lat: lerp(from.lat, to.lat, share),
    lon: lerp(from.lon, to.lon, share),
    distanceM: lerp(from.distanceM, to.distanceM, share),
    movingS: lerp(from.movingS, to.movingS, share),
    gap: to.gap,
  }
}

export const lerp = (from: number, to: number, share: number) =>
  from + (to - from) * share
