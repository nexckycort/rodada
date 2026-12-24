import type { LatLon } from '@rodada/core'

export type Bounds = {
  readonly minLat: number
  readonly minLon: number
  readonly maxLat: number
  readonly maxLon: number
}

export const boundsOf = (points: readonly LatLon[]): Bounds | null => {
  if (points.length === 0) return null
  const lats = points.map((point) => point.lat)
  const lons = points.map((point) => point.lon)
  return {
    minLat: Math.min(...lats),
    minLon: Math.min(...lons),
    maxLat: Math.max(...lats),
    maxLon: Math.max(...lons),
  }
}

export const boundsAround = (
  points: readonly LatLon[],
  marginDeg: number
): Bounds | null => {
  const bounds = boundsOf(points)
  return (
    bounds && {
      minLat: bounds.minLat - marginDeg,
      minLon: bounds.minLon - marginDeg,
      maxLat: bounds.maxLat + marginDeg,
      maxLon: bounds.maxLon + marginDeg,
    }
  )
}

export const centerOf = (bounds: Bounds): LatLon => ({
  lat: (bounds.minLat + bounds.maxLat) / 2,
  lon: (bounds.minLon + bounds.maxLon) / 2,
})

export const zoomForBounds = (bounds: Bounds) => {
  const span = Math.max(
    bounds.maxLon - bounds.minLon,
    (bounds.maxLat - bounds.minLat) * 1.6,
    0.002
  )
  return Math.max(2, Math.min(17, Math.log2(360 / span) - 0.6))
}

export const projectTrack = (
  points: readonly LatLon[],
  width: number,
  height: number,
  padding: number
) => {
  const bounds = boundsOf(points)
  if (!bounds) return []
  const cos = Math.cos((((bounds.minLat + bounds.maxLat) / 2) * Math.PI) / 180)
  const spanX = Math.max((bounds.maxLon - bounds.minLon) * cos, 1e-9)
  const spanY = Math.max(bounds.maxLat - bounds.minLat, 1e-9)
  const scale = Math.min(
    (width - padding * 2) / spanX,
    (height - padding * 2) / spanY
  )
  const offsetX = (width - spanX * scale) / 2
  const offsetY = (height - spanY * scale) / 2
  return points.map((point) => ({
    x: offsetX + (point.lon - bounds.minLon) * cos * scale,
    y: offsetY + (bounds.maxLat - point.lat) * scale,
  }))
}
