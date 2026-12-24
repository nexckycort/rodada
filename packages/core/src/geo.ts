import type { LatLon } from './model.ts'

export const EARTH_RADIUS_M = 6_371_008.8
const RAD = Math.PI / 180

export const haversineM = (a: LatLon, b: LatLon) => {
  const dLat = (b.lat - a.lat) * RAD
  const dLon = (b.lon - a.lon) * RAD
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)))
}

export const bearingDeg = (from: LatLon, to: LatLon) => {
  const dLon = (to.lon - from.lon) * RAD
  const y = Math.sin(dLon) * Math.cos(to.lat * RAD)
  const x =
    Math.cos(from.lat * RAD) * Math.sin(to.lat * RAD) -
    Math.sin(from.lat * RAD) * Math.cos(to.lat * RAD) * Math.cos(dLon)
  return (Math.atan2(y, x) / RAD + 360) % 360
}

export const turnDeg = (from: number, to: number) =>
  ((((to - from) % 360) + 540) % 360) - 180

export const hideEnds = <Point extends LatLon>(
  points: readonly Point[],
  radiusM: number
): readonly Point[] => {
  const start = points[0]
  const end = points.at(-1)
  if (start === undefined || end === undefined) return []
  const from = points.findIndex((point) => haversineM(start, point) > radiusM)
  const to = points.findLastIndex((point) => haversineM(end, point) > radiusM)
  return from === -1 || to < from ? [] : points.slice(from, to + 1)
}

export const simplify = (points: readonly LatLon[], toleranceM: number) =>
  thin(points, toleranceM).map((point) => ({ lat: point.lat, lon: point.lon }))

export const thin = <Point extends LatLon>(
  points: readonly Point[],
  toleranceM: number
): readonly Point[] => {
  const first = points[0]
  if (first === undefined || points.length < 3) return points
  const scaleX = EARTH_RADIUS_M * RAD * Math.cos(first.lat * RAD)
  const scaleY = EARTH_RADIUS_M * RAD
  const xs = points.map((point) => (point.lon - first.lon) * scaleX)
  const ys = points.map((point) => (point.lat - first.lat) * scaleY)
  const keep = new Uint8Array(points.length)
  keep[0] = 1
  keep[points.length - 1] = 1
  const stack: [number, number][] = [[0, points.length - 1]]
  while (stack.length > 0) {
    const range = stack.pop()
    if (range === undefined) break
    const farthest = farthestFromChord(xs, ys, range[0], range[1])
    if (farthest.distance > toleranceM) {
      keep[farthest.index] = 1
      stack.push([range[0], farthest.index], [farthest.index, range[1]])
    }
  }
  return points.filter((_, index) => keep[index] === 1)
}

const farthestFromChord = (
  xs: readonly number[],
  ys: readonly number[],
  start: number,
  end: number
) => {
  const ax = xs[start] ?? 0
  const ay = ys[start] ?? 0
  const dx = (xs[end] ?? 0) - ax
  const dy = (ys[end] ?? 0) - ay
  const lengthSq = dx * dx + dy * dy
  const best = { index: start, distance: 0 }
  for (let index = start + 1; index < end; index++) {
    const px = (xs[index] ?? 0) - ax
    const py = (ys[index] ?? 0) - ay
    const along =
      lengthSq === 0
        ? 0
        : Math.max(0, Math.min(1, (px * dx + py * dy) / lengthSq))
    const distance = Math.hypot(px - along * dx, py - along * dy)
    if (distance > best.distance) {
      best.index = index
      best.distance = distance
    }
  }
  return best
}

export const median = (values: readonly number[]) => {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  if (sorted.length % 2 === 1) return sorted[middle] ?? 0
  return ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2
}
