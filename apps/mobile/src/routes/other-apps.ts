import { haversineM, type LatLon } from '@rodada/core'

const MAX_WAYPOINTS = 9

export const googleMapsUrl = (points: readonly LatLon[]) =>
  `https://www.google.com/maps/dir/?${new URLSearchParams({
    api: '1',
    travelmode: 'two-wheeler',
    destination: coordinates(points.at(-1)),
    waypoints: waypointsAlong(points).map(coordinates).join('|'),
  }).toString()}`

export const wazeUrl = (points: readonly LatLon[]) =>
  `https://waze.com/ul?${new URLSearchParams({
    ll: coordinates(points.at(-1)),
    navigate: 'yes',
  }).toString()}`

export const waypointsAlong = (points: readonly LatLon[]) => {
  const traveled = distancesAlong(points)
  const spacing = (traveled.at(-1) ?? 0) / MAX_WAYPOINTS
  const indexes = Array.from({ length: MAX_WAYPOINTS }, (_, step) =>
    traveled.findIndex((distance) => distance >= step * spacing)
  )
  return [...new Set(indexes)]
    .filter((index) => index < points.length - 1)
    .flatMap((index) => points[index] ?? [])
}

const distancesAlong = (points: readonly LatLon[]) => {
  const total = { m: 0 }
  return points.map((point, index) => {
    const previous = points[index - 1]
    total.m += previous ? haversineM(previous, point) : 0
    return total.m
  })
}

const coordinates = (point: LatLon | undefined) =>
  point ? `${point.lat.toFixed(6)},${point.lon.toFixed(6)}` : ''
