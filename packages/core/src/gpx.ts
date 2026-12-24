import type { GpsSample, Stop } from './model.ts'

export const toGpx = (input: {
  readonly name: string
  readonly samples: readonly GpsSample[]
  readonly stops: readonly Stop[]
}) => {
  const start = input.samples[0]
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<gpx version="1.1" creator="Rodada" xmlns="http://www.topografix.com/GPX/1/1">',
    '  <metadata>',
    `    <name>${escapeXml(input.name)}</name>`,
    ...(start === undefined ? [] : [`    <time>${isoTime(start.t)}</time>`]),
    '  </metadata>',
    ...input.stops.flatMap((stop) => [
      `  <wpt lat="${stop.lat.toFixed(7)}" lon="${stop.lon.toFixed(7)}">`,
      `    <time>${isoTime(stop.startedAt)}</time>`,
      `    <name>${escapeXml(stop.placeName ?? stopLabel(stop))}</name>`,
      ...(stop.note === null
        ? []
        : [`    <desc>${escapeXml(stop.note)}</desc>`]),
      ...(stop.kind === null ? [] : [`    <type>${stop.kind}</type>`]),
      '  </wpt>',
    ]),
    '  <trk>',
    `    <name>${escapeXml(input.name)}</name>`,
    '    <trkseg>',
    ...input.samples.flatMap((sample) => [
      `      <trkpt lat="${sample.lat.toFixed(7)}" lon="${sample.lon.toFixed(7)}">`,
      ...(sample.alt === null
        ? []
        : [`        <ele>${sample.alt.toFixed(1)}</ele>`]),
      `        <time>${isoTime(sample.t)}</time>`,
      '      </trkpt>',
    ]),
    '    </trkseg>',
    '  </trk>',
    '</gpx>',
  ]
  return `${lines.join('\n')}\n`
}

const stopLabel = (stop: Stop) =>
  `Parada ${Math.round(stop.durationS / 60)} min`

const isoTime = (t: number) => new Date(t).toISOString()

export const escapeXml = (value: string) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
