import type { LatLon } from '@rodada/core'

type RoutePoint = LatLon & { readonly gap: boolean }

export const routeLines = (
  points: readonly RoutePoint[],
  gap: boolean
): GeoJSON.FeatureCollection => ({
  type: 'FeatureCollection',
  features: points
    .reduce<[number, number][][]>((lines, point, index) => {
      const previous = points[index - 1]
      if (!previous || point.gap !== gap) return lines
      if (index === 1 || previous.gap !== gap)
        lines.push([[previous.lon, previous.lat]])
      lines.at(-1)?.push([point.lon, point.lat])
      return lines
    }, [])
    .map((coordinates) => ({
      type: 'Feature',
      properties: {},
      geometry: { type: 'LineString', coordinates },
    })),
})

export const pointsAt = (points: readonly LatLon[]): GeoJSON.MultiPoint => ({
  type: 'MultiPoint',
  coordinates: points.map((point) => [point.lon, point.lat]),
})
