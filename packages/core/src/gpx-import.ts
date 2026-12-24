import type { GpsSample, LatLon } from './model.ts'

export type GpxTrack = {
  readonly name: string | null
  readonly samples: readonly GpsSample[]
}

export const fromGpx = (xml: string): readonly GpxTrack[] =>
  [...xml.matchAll(/<trk[\s>][\s\S]*?<\/trk>/g)]
    .map((match) => ({
      name: textOf(match[0].split(/<trkseg/)[0] ?? '', 'name'),
      samples: trackSamples(match[0]),
    }))
    .filter((track) => track.samples.length >= 2)

const trackSamples = (track: string) => {
  const byTime = new Map(
    [...track.matchAll(/<trkpt\s([^>]*[^/>])>([\s\S]*?)<\/trkpt>/g)]
      .map((match) => toSample(match[1] ?? '', match[2] ?? ''))
      .filter((sample) => sample !== null)
      .map((sample) => [sample.t, sample] as const)
  )
  return [...byTime.values()].sort((a, b) => a.t - b.t)
}

const toSample = (attributes: string, body: string): GpsSample | null => {
  const position = coordinates(attributes)
  const t = Date.parse(textOf(body, 'time') ?? '')
  const alt = Number.parseFloat(textOf(body, 'ele') ?? '')
  return position !== null && Number.isFinite(t)
    ? {
        t,
        ...position,
        alt: Number.isFinite(alt) ? alt : null,
        accuracy: null,
        speed: null,
        heading: null,
      }
    : null
}

export const coordinates = (attributes: string): LatLon | null => {
  const lat = attribute(attributes, 'lat')
  const lon = attribute(attributes, 'lon')
  return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null
}

const attribute = (attributes: string, name: 'lat' | 'lon') =>
  Number.parseFloat(
    attributes.match(new RegExp(`\\b${name}\\s*=\\s*["']([^"']*)["']`))?.[1] ??
      ''
  )

export const textOf = (xml: string, tag: 'name' | 'time' | 'ele') => {
  const raw = xml
    .match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`))?.[1]
    ?.replace(/^\s*<!\[CDATA\[([\s\S]*)\]\]>\s*$/, '$1')
    .trim()
  return raw === undefined || raw === '' ? null : unescapeXml(raw)
}

const unescapeXml = (value: string) =>
  value
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&apos;', "'")
    .replaceAll('&amp;', '&')
