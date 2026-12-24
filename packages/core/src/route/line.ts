import { EARTH_RADIUS_M, haversineM } from '../geo.ts'
import type { LatLon } from '../model.ts'

export type RoutePoint = LatLon & { readonly alt: number | null }

export type RouteLine = {
  readonly points: readonly LatLon[]
  readonly alongM: readonly number[]
  readonly lengthM: number
  readonly loose: boolean
}

export type RouteMatch = LatLon & {
  readonly alongM: number
  readonly distanceM: number
  readonly bearing: number
}

const RAD = Math.PI / 180

const M_PER_DEGREE = EARTH_RADIUS_M * RAD

export const routeLine = (
  points: readonly LatLon[],
  loose: boolean
): RouteLine => {
  const total = { m: 0 }
  const alongM = points.map((point, index) => {
    const previous = points[index - 1]
    if (previous !== undefined) total.m += haversineM(previous, point)
    return total.m
  })
  return { points, alongM, lengthM: total.m, loose }
}

export const bearingDeg = (from: LatLon, to: LatLon) => {
  const x = (to.lon - from.lon) * Math.cos(((from.lat + to.lat) / 2) * RAD)
  return (Math.atan2(x, to.lat - from.lat) / RAD + 360) % 360
}

export const angleBetween = (a: number, b: number) =>
  Math.abs(((a - b + 540) % 360) - 180)

export const pointAt = (line: RouteLine, alongM: number): LatLon | null => {
  const index = segmentAt(line, alongM)
  const from = line.points[index]
  const to = line.points[index + 1]
  if (from === undefined || to === undefined) return from ?? null
  const start = line.alongM[index] ?? 0
  const length = (line.alongM[index + 1] ?? start) - start
  const part =
    length === 0 ? 0 : Math.max(0, Math.min(1, (alongM - start) / length))
  return {
    lat: from.lat + (to.lat - from.lat) * part,
    lon: from.lon + (to.lon - from.lon) * part,
  }
}

export const segmentAt = (line: RouteLine, alongM: number) => {
  const range = { low: 0, high: Math.max(0, line.points.length - 2) }
  while (range.low < range.high) {
    const middle = Math.ceil((range.low + range.high) / 2)
    if ((line.alongM[middle] ?? 0) <= alongM) range.low = middle
    else range.high = middle - 1
  }
  return range.low
}

export const bestMatch = (
  line: RouteLine,
  position: LatLon,
  range: { readonly fromM: number; readonly toM: number },
  penalty: (match: RouteMatch) => number = () => 0
): RouteMatch | null => {
  const best: { match: RouteMatch | null; cost: number } = {
    match: null,
    cost: Infinity,
  }
  eachMatch(line, position, range, (match) => {
    if (match.distanceM >= best.cost) return
    const cost = match.distanceM + penalty(match)
    if (cost >= best.cost) return
    best.match = match
    best.cost = cost
  })
  return best.match
}

export const passesNear = (
  line: RouteLine,
  position: LatLon,
  withinM: number,
  accepts: (match: RouteMatch) => boolean
): readonly RouteMatch[] => {
  const passes: RouteMatch[] = []
  const pass: { best: RouteMatch | null } = { best: null }
  const close = () => {
    if (pass.best !== null) passes.push(pass.best)
    pass.best = null
  }
  eachMatch(line, position, { fromM: 0, toM: line.lengthM }, (match) => {
    if (match.distanceM > withinM || !accepts(match)) return close()
    if (pass.best === null || match.distanceM < pass.best.distanceM)
      pass.best = match
  })
  close()
  return passes
}

const eachMatch = (
  line: RouteLine,
  position: LatLon,
  range: { readonly fromM: number; readonly toM: number },
  visit: (match: RouteMatch) => void
) => {
  const scaleX = M_PER_DEGREE * Math.cos(position.lat * RAD)
  for (
    let index = segmentAt(line, range.fromM);
    index < line.points.length - 1;
    index++
  ) {
    const from = line.points[index]
    const to = line.points[index + 1]
    const start = line.alongM[index] ?? 0
    const length = (line.alongM[index + 1] ?? start) - start
    if (from === undefined || to === undefined || start > range.toM) return
    if (length === 0) continue
    const ax = (from.lon - position.lon) * scaleX
    const ay = (from.lat - position.lat) * M_PER_DEGREE
    const dx = (to.lon - from.lon) * scaleX
    const dy = (to.lat - from.lat) * M_PER_DEGREE
    const free = -(ax * dx + ay * dy) / (dx * dx + dy * dy)
    const part = Math.max(
      (range.fromM - start) / length,
      0,
      Math.min((range.toM - start) / length, 1, free)
    )
    visit({
      lat: from.lat + (to.lat - from.lat) * part,
      lon: from.lon + (to.lon - from.lon) * part,
      alongM: start + length * part,
      distanceM: Math.hypot(ax + part * dx, ay + part * dy),
      bearing: (Math.atan2(dx, dy) / RAD + 360) % 360,
    })
  }
}
