import type { GpsSample, LatLon } from '../src/model.ts'
import { bearingDeg, pointAt, routeLine } from '../src/route/line.ts'
import { MEDELLIN, mulberry32, RIDE_START } from './synth.ts'

const METERS_PER_DEG = 111_195

export type Meters = readonly [east: number, north: number]

export const at = ([east, north]: Meters): LatLon => ({
  lat: MEDELLIN.lat + north / METERS_PER_DEG,
  lon:
    MEDELLIN.lon +
    east / (METERS_PER_DEG * Math.cos((MEDELLIN.lat * Math.PI) / 180)),
})

export const path = (...corners: readonly Meters[]) => corners.map(at)

export const rideAlong = (
  points: readonly LatLon[],
  options: {
    readonly kmh?: number
    readonly noiseM?: number
    readonly accuracy?: number
    readonly from?: GpsSample | undefined
    readonly everyS?: number
    readonly compass?: boolean
    readonly seed?: number
  } = {}
): GpsSample[] => {
  const line = routeLine(points, false)
  const everyS = options.everyS ?? 1
  const speed = (options.kmh ?? 50) / 3.6
  const random = mulberry32(options.seed ?? 11)
  const noiseM = options.noiseM ?? 3
  const wobble = { east: 0, north: 0 }
  const startT = options.from ? options.from.t + 1000 : RIDE_START
  return Array.from(
    { length: Math.floor(line.lengthM / (speed * everyS)) + 1 },
    (_, index) => {
      const alongM = Math.min(line.lengthM, index * speed * everyS)
      const place = pointAt(line, alongM) ?? MEDELLIN
      const ahead = pointAt(line, Math.min(line.lengthM, alongM + 1)) ?? place
      wobble.east = 0.9 * wobble.east + noiseM * 0.7 * (random() - 0.5) * 2
      wobble.north = 0.9 * wobble.north + noiseM * 0.7 * (random() - 0.5) * 2
      return {
        t: startT + index * everyS * 1000,
        lat: place.lat + wobble.north / METERS_PER_DEG,
        lon: place.lon + wobble.east / METERS_PER_DEG,
        alt: null,
        accuracy: options.accuracy ?? 6,
        speed,
        heading:
          options.compass === false || alongM >= line.lengthM
            ? null
            : bearingDeg(place, ahead),
      }
    }
  )
}
