import { decodeSamples } from '@rodada/core'

export const trackLineWkt = (track: string) => {
  const points = decodeSamples(track)
    .filter(
      (sample) =>
        Math.abs(sample.lat) <= 90 &&
        Math.abs(sample.lon) <= 180 &&
        Number.isFinite(sample.lat + sample.lon)
    )
    .map((sample) => `${sample.lon} ${sample.lat}`)
  return points.length < 2 ? null : `LINESTRING(${points.join(', ')})`
}
