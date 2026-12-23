import { haversineM } from './geo.ts'
import type { GpsSample } from './model.ts'
import { impliedMps } from './motion.ts'
import { RIDE_TUNING } from './tuning.ts'

export const dropStaleStart = (samples: readonly GpsSample[]) => {
  const first = samples[0]
  if (first === undefined) return samples
  const jump = samples.findIndex(
    (sample) => haversineM(first, sample) > RIDE_TUNING.stillRadiusM
  )
  const last = samples[jump - 1]
  if (last === undefined) return samples
  const landed = samples.slice(jump, jump + RIDE_TUNING.maxConsecutiveRejects)
  const teleported =
    landed.length === RIDE_TUNING.maxConsecutiveRejects &&
    landed.every(
      (sample) =>
        haversineM(last, sample) > RIDE_TUNING.gapM &&
        impliedMps(last, sample) > RIDE_TUNING.maxSpeedMps
    )
  return teleported ? samples.slice(jump) : samples
}
