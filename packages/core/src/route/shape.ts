import { analyzeElevation } from '../elevation.ts'
import { haversineM, median, thin } from '../geo.ts'
import type { ElevationPoint, GpsSample } from '../model.ts'
import { RIDE_TUNING } from '../tuning.ts'
import { routeLine, type RoutePoint } from './line.ts'
import { ROUTE_TUNING } from './tuning.ts'

export type RouteShape = {
  readonly points: readonly RoutePoint[]
  readonly distanceM: number
  readonly gainM: number | null
  readonly lossM: number | null
  readonly elevation: readonly ElevationPoint[]
  readonly loose: boolean
}

export const shapeRoute = (
  points: readonly RoutePoint[],
  toleranceM: number = ROUTE_TUNING.simplifyM
): RouteShape | null => {
  const distinct = points.filter((point, index) => {
    const previous = points[index - 1]
    return (
      previous === undefined ||
      previous.lat !== point.lat ||
      previous.lon !== point.lon
    )
  })
  const raw = routeLine(distinct, false)
  if (raw.lengthM < ROUTE_TUNING.minLengthM) return null
  const kept = fit(distinct, toleranceM)
  const climb = analyzeElevation(distinct, raw.alongM)
  const measured = climb.minAltM !== null
  return {
    points: kept.map((point) => ({
      lat: point.lat,
      lon: point.lon,
      alt: point.alt,
    })),
    distanceM: routeLine(kept, false).lengthM,
    gainM: measured ? climb.gainM : null,
    lossM: measured ? climb.lossM : null,
    elevation: climb.profile,
    loose:
      median(
        raw.alongM
          .slice(1)
          .map((alongM, index) => alongM - (raw.alongM[index] ?? 0))
      ) > ROUTE_TUNING.looseSpacingM,
  }
}

export const thinBetween = (
  points: readonly RoutePoint[],
  marks: readonly number[],
  toleranceM: number = ROUTE_TUNING.simplifyM
): {
  readonly points: readonly RoutePoint[]
  readonly marks: readonly number[]
} => {
  const cuts = [...new Set([0, ...marks, points.length - 1])].sort(
    (a, b) => a - b
  )
  const kept = points.slice(0, 1)
  const moved = new Map([[0, 0]])
  cuts.slice(1).forEach((cut, index) => {
    kept.push(...thin(points.slice(cuts[index], cut + 1), toleranceM).slice(1))
    moved.set(cut, kept.length - 1)
  })
  return kept.length > ROUTE_TUNING.maxPoints &&
    toleranceM < ROUTE_TUNING.coarsestM
    ? thinBetween(points, marks, Math.max(1, toleranceM * 2))
    : { points: kept, marks: marks.map((mark) => moved.get(mark) ?? 0) }
}

export const shapeFromRide = (
  samples: readonly GpsSample[]
): RouteShape | null => {
  const shape = shapeRoute(
    samples.reduce<GpsSample[]>((kept, sample) => {
      const last = kept.at(-1)
      if (
        (sample.accuracy ?? 0) <= RIDE_TUNING.maxAccuracyM &&
        (last === undefined ||
          haversineM(last, sample) >= ROUTE_TUNING.recordedStepM)
      )
        kept.push(sample)
      return kept
    }, [])
  )
  return shape && { ...shape, loose: false }
}

const fit = (
  points: readonly RoutePoint[],
  toleranceM: number
): readonly RoutePoint[] => {
  const kept = thin(points, toleranceM)
  return kept.length <= ROUTE_TUNING.maxPoints
    ? kept
    : fit(points, Math.max(1, toleranceM * 2))
}
