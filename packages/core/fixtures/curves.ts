import type { GpsSample } from '../src/model.ts'
import { MEDELLIN, RIDE_START } from './synth.ts'

export type Bend = {
  readonly seconds: number
  readonly kmh: number
  readonly turnDegPerS?: number
}

const METERS_PER_DEG = 111_320
const STEP_S = 0.05

export const synthesizeBends = (
  bends: readonly Bend[],
  options: {
    readonly heading: boolean
    readonly noiseM?: number
    readonly headingNoiseDeg?: number
    readonly seed?: number
  }
): GpsSample[] => {
  const pose = { x: 0, y: 0, course: 20, t: 0 }
  const noise = { x: 0, y: 0 }
  const gauss = gaussian(options.seed ?? 11)
  const noiseM = options.noiseM ?? 3
  return bends.flatMap((bend) =>
    Array.from({ length: bend.seconds }, (): GpsSample => {
      Array.from({ length: Math.round(1 / STEP_S) }).forEach(() => {
        pose.course += (bend.turnDegPerS ?? 0) * STEP_S
        const course = (pose.course * Math.PI) / 180
        pose.x += Math.sin(course) * (bend.kmh / 3.6) * STEP_S
        pose.y += Math.cos(course) * (bend.kmh / 3.6) * STEP_S
      })
      pose.t += 1
      noise.x = 0.9 * noise.x + 0.436 * noiseM * gauss()
      noise.y = 0.9 * noise.y + 0.436 * noiseM * gauss()
      const heading =
        pose.course + (options.headingNoiseDeg ?? 1) * gauss() + 3600
      return {
        t: RIDE_START + pose.t * 1000,
        lat: MEDELLIN.lat + (pose.y + noise.y) / METERS_PER_DEG,
        lon:
          MEDELLIN.lon +
          (pose.x + noise.x) /
            (METERS_PER_DEG * Math.cos((MEDELLIN.lat * Math.PI) / 180)),
        alt: null,
        accuracy: 5,
        speed: bend.kmh / 3.6 + 0.2 * gauss(),
        heading: options.heading ? heading % 360 : null,
      }
    })
  )
}

const gaussian = (seed: number) => {
  const state = { value: seed }
  const random = () => {
    state.value = (state.value * 48_271) % 2_147_483_647
    return state.value / 2_147_483_647
  }
  return () =>
    Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random())
}
