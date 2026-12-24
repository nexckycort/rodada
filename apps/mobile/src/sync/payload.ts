import type { BikeInput, RideInput } from '@rodada/contracts'
import { type Bike, encodeSamples, type PauseInterval } from '@rodada/core'
import type { RideDetail } from '../storage/rides'

const TITLE_MAX = 120

export const rideInput = (
  ride: RideDetail,
  fallbackTitle: string
): RideInput => ({
  title: (ride.title ?? fallbackTitle).slice(0, TITLE_MAX),
  bikeId: ride.bikeId,
  startedAt: Math.round(ride.startedAt),
  endedAt: Math.round(ride.endedAt ?? ride.samples.at(-1)?.t ?? ride.startedAt),
  editedAt: ride.updatedAt,
  stats: {
    ...ride.analysis.stats,
    stopCount: Math.round(ride.analysis.stats.stopCount),
  },
  track: encodeSamples(ride.samples),
  pauses: ride.pauses.map(interval),
  crop: ride.crop === null ? null : interval(ride.crop),
  stops: ride.allStops.map((stop) => ({
    id: stop.id,
    startedAt: Math.round(stop.startedAt),
    endedAt: Math.round(stop.endedAt),
    durationS: stop.durationS,
    lat: stop.lat,
    lon: stop.lon,
    kind: stop.kind,
    placeName: stop.placeName,
    note: stop.note,
    expense: stop.expense,
    fuel: stop.fuel,
  })),
})

export const bikeInput = (bike: Bike): BikeInput => ({
  name: bike.name,
  brand: bike.brand,
  model: bike.model,
  cc: bike.cc === null ? null : Math.round(bike.cc),
  odometerKm: bike.odometerKm,
  kmPerLiter: bike.kmPerLiter,
  fuelPricePerLiter: bike.fuelPricePerLiter,
  fuelUnit: bike.fuelUnit,
  plate: bike.plate,
  year: bike.year,
  tankLiters: bike.tankLiters,
})

const interval = (value: PauseInterval) => ({
  from: Math.round(value.from),
  to: Math.round(value.to),
})
