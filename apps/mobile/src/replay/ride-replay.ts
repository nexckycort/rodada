import { buildReplay } from '@rodada/core'
import { stopsWithin, visibleSamples } from '../share/shareable'
import type { RideDetail } from '../storage/rides'

export const rideReplay = (
  ride: Pick<RideDetail, 'samples' | 'crop' | 'pauses' | 'stops'>,
  hidden: boolean
) => {
  const samples = visibleSamples(ride, hidden)
  const stops = hidden ? stopsWithin(ride.stops, samples) : ride.stops
  return {
    stops,
    replay: buildReplay({ samples, pauses: ride.pauses, stops }),
  }
}
