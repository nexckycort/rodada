import { coordinates, textOf } from '../gpx-import.ts'
import { escapeXml } from '../gpx.ts'
import type { RoutePoint } from './line.ts'

export type GpxRoute = {
  readonly name: string | null
  readonly points: readonly RoutePoint[]
}

export const routesFromGpx = (xml: string): readonly GpxRoute[] => {
  const tracks = elements(xml, 'trk', ['trkpt'])
  if (tracks.length > 0) return tracks
  const routes = elements(xml, 'rte', ['rtept', 'rpt'])
  if (routes.length > 0) return routes
  const waypoints = pointsOf(xml, ['wpt'])
  return waypoints.length < 2
    ? []
    : [
        {
          name: textOf(
            xml.match(/<metadata>[\s\S]*?<\/metadata>/)?.[0] ?? '',
            'name'
          ),
          points: waypoints,
        },
      ]
}

export const routeToGpx = (route: {
  readonly name: string
  readonly points: readonly RoutePoint[]
}) =>
  `${[
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<gpx version="1.1" creator="Rodada" xmlns="http://www.topografix.com/GPX/1/1">',
    '  <trk>',
    `    <name>${escapeXml(route.name)}</name>`,
    '    <trkseg>',
    ...route.points.map((point) =>
      point.alt === null
        ? `      <trkpt lat="${point.lat.toFixed(6)}" lon="${point.lon.toFixed(6)}"/>`
        : `      <trkpt lat="${point.lat.toFixed(6)}" lon="${point.lon.toFixed(6)}"><ele>${point.alt.toFixed(1)}</ele></trkpt>`
    ),
    '    </trkseg>',
    '  </trk>',
    '</gpx>',
  ].join('\n')}\n`

const elements = (
  xml: string,
  tag: 'trk' | 'rte',
  pointTags: readonly string[]
) =>
  [...xml.matchAll(new RegExp(`<${tag}[\\s>][\\s\\S]*?</${tag}>`, 'g'))]
    .map((match) => ({
      name: textOf(match[0].split(/<(?:trkseg|rtept)/)[0] ?? '', 'name'),
      points: pointsOf(match[0], pointTags),
    }))
    .filter((route) => route.points.length >= 2)

const pointsOf = (xml: string, tags: readonly string[]) => {
  const openings = [
    ...xml.matchAll(
      new RegExp(`<(?:[\\w-]+:)?(?:${tags.join('|')})\\s([^>]*)>`, 'g')
    ),
  ]
  return openings.flatMap((opening, index): RoutePoint[] => {
    const position = coordinates(opening[1] ?? '')
    if (position === null) return []
    const alt = Number.parseFloat(
      textOf(
        xml.slice(
          opening.index + opening[0].length,
          openings[index + 1]?.index ?? xml.length
        ),
        'ele'
      ) ?? ''
    )
    return [{ ...position, alt: Number.isFinite(alt) ? alt : null }]
  })
}
