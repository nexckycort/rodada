import { analyzeRide, cropSamples, hideEnds } from '@rodada/core'
import type { RideDetail } from '../storage/rides'

export const HIDDEN_RADIUS_M = 300

export const visibleSamples = (
  ride: Pick<RideDetail, 'samples' | 'crop'>,
  hidden: boolean
) => {
  const visible = ride.crop
    ? cropSamples(ride.samples, ride.crop)
    : ride.samples
  return hidden ? hideEnds(visible, HIDDEN_RADIUS_M) : visible
}

export const stopsWithin = (
  stops: RideDetail['stops'],
  samples: RideDetail['samples']
) => {
  const from = samples[0]?.t ?? Infinity
  const to = samples.at(-1)?.t ?? -Infinity
  return stops.filter((stop) => stop.startedAt >= from && stop.endedAt <= to)
}

export const shareable = (ride: RideDetail, hidden: boolean): RideDetail => {
  const samples = visibleSamples(ride, hidden)
  if (!hidden) return { ...ride, samples }
  const { segments, bounds } = analyzeRide(samples, { pauses: ride.pauses })
  return {
    ...ride,
    samples,
    stops: stopsWithin(ride.stops, samples),
    analysis: { ...ride.analysis, segments, bounds },
  }
}
