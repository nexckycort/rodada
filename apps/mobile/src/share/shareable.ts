import { analyzeRide, cropSamples, hideEnds } from '@rodada/core'
import type { RideDetail } from '../storage/rides'

export const HIDDEN_RADIUS_M = 300

export const shareable = (ride: RideDetail, hidden: boolean): RideDetail => {
  const visible = ride.crop
    ? cropSamples(ride.samples, ride.crop)
    : ride.samples
  if (!hidden) return { ...ride, samples: visible }
  const samples = hideEnds(visible, HIDDEN_RADIUS_M)
  const from = samples[0]?.t ?? Infinity
  const to = samples.at(-1)?.t ?? -Infinity
  const { segments, bounds } = analyzeRide(samples, { pauses: ride.pauses })
  return {
    ...ride,
    samples,
    stops: ride.stops.filter(
      (stop) => stop.startedAt >= from && stop.endedAt <= to
    ),
    analysis: { ...ride.analysis, segments, bounds },
  }
}
