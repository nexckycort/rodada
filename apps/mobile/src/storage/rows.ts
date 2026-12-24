import { GarageData } from '@rodada/contracts'
import {
  type Bike,
  type FuelFill,
  type GpsSample,
  type LatLon,
  type Money,
  type PauseInterval,
  type RideStats,
  STOP_KINDS,
  type Stop,
  type StopKind,
  type StopPhoto,
} from '@rodada/core'
import { Option, Schema } from 'effect'

export type SampleRow = {
  t: number
  lat: number
  lon: number
  alt: number | null
  accuracy: number | null
  speed: number | null
  heading: number | null
}

export type PauseRow = { from_t: number; to_t: number | null }

export type RideRow = {
  id: string
  title: string | null
  bike_id: string | null
  status: 'recording' | 'finished'
  started_at: number
  ended_at: number | null
  crop_from: number | null
  crop_to: number | null
  stats_json: string | null
  preview_json: string | null
  synced_at: number | null
  updated_at: number
  deleted_at: number | null
  odometer_applied_km: number | null
}

export type StopRow = {
  id: string
  ride_id: string
  started_at: number
  ended_at: number
  lat: number
  lon: number
  kind: string | null
  place_name: string | null
  note: string | null
  expense_amount: number | null
  expense_currency: string | null
  fuel_liters: number | null
  fuel_total_amount: number | null
  fuel_total_currency: string | null
  updated_at: number
}

export type PhotoRow = {
  id: string
  stop_id: string
  uri: string
  remote_url: string | null
  synced: number
}

export type BikeRow = {
  id: string
  name: string
  brand: string | null
  model: string | null
  cc: number | null
  odometer_km: number
  km_per_liter: number | null
  fuel_price_amount: number | null
  fuel_price_currency: string | null
  fuel_unit: string
  plate: string | null
  year: number | null
  tank_liters: number | null
  active: number
  updated_at: number
  synced_at: number | null
  deleted_at: number | null
}

export type GarageRow = {
  id: string
  bike_id: string
  data_json: string
  updated_at: number
  synced_at: number | null
  deleted_at: number | null
}

export type GarageRecord<Data extends GarageData = GarageData> = {
  readonly id: string
  readonly bikeId: string
  readonly editedAt: number
  readonly data: Data
}

export const sampleFromRow = (row: SampleRow): GpsSample => ({
  t: row.t,
  lat: row.lat,
  lon: row.lon,
  alt: row.alt,
  accuracy: row.accuracy,
  speed: row.speed,
  heading: row.heading,
})

export const sampleParams = (rideId: string, sample: GpsSample) => [
  rideId,
  sample.t,
  sample.lat,
  sample.lon,
  sample.alt,
  sample.accuracy,
  sample.speed,
  sample.heading,
]

export const pauseFromRow = (row: PauseRow, now: number): PauseInterval => ({
  from: row.from_t,
  to: row.to_t ?? now,
})

export const cropFromRow = (row: RideRow): PauseInterval | null =>
  row.crop_from === null || row.crop_to === null
    ? null
    : { from: row.crop_from, to: row.crop_to }

const NullableNumber = Schema.NullOr(Schema.Number)

const StatsJson = Schema.fromJsonString(
  Schema.Struct({
    distanceM: Schema.Number,
    elapsedS: Schema.Number,
    movingS: Schema.Number,
    stoppedS: Schema.Number,
    avgMovingKmh: Schema.Number,
    avgTotalKmh: Schema.Number,
    maxKmh: Schema.Number,
    elevationGainM: Schema.Number,
    elevationLossM: Schema.Number,
    minAltM: NullableNumber,
    maxAltM: NullableNumber,
    stopCount: Schema.Number,
  })
)

const PreviewJson = Schema.fromJsonString(
  Schema.Array(Schema.Struct({ lat: Schema.Number, lon: Schema.Number }))
)

export const statsFromJson = (json: string | null): RideStats | null =>
  json === null
    ? null
    : Option.getOrNull(Schema.decodeUnknownOption(StatsJson)(json))

export const previewFromJson = (json: string | null): readonly LatLon[] =>
  json === null
    ? []
    : Option.getOrElse(Schema.decodeUnknownOption(PreviewJson)(json), () => [])

const money = (amount: number | null, currency: string | null): Money | null =>
  amount === null || currency === null ? null : { amount, currency }

const stopKind = (kind: string | null): StopKind | null =>
  STOP_KINDS.find((known) => known === kind) ?? null

export const stopFromRow = (
  row: StopRow,
  photos: readonly StopPhoto[]
): Stop => ({
  id: row.id,
  startedAt: row.started_at,
  endedAt: row.ended_at,
  durationS: Math.round((row.ended_at - row.started_at) / 1000),
  lat: row.lat,
  lon: row.lon,
  kind: stopKind(row.kind),
  placeName: row.place_name,
  note: row.note,
  expense: money(row.expense_amount, row.expense_currency),
  fuel:
    row.fuel_liters === null
      ? null
      : {
          liters: row.fuel_liters,
          total: money(row.fuel_total_amount, row.fuel_total_currency),
        },
  photos,
})

export const photoFromRow = (row: PhotoRow): StopPhoto => ({
  id: row.id,
  uri: row.uri,
  remoteUrl: row.remote_url,
})

export type StopPatch = {
  readonly kind?: StopKind | null
  readonly placeName?: string | null
  readonly note?: string | null
  readonly expense?: Money | null
  readonly fuel?: FuelFill | null
}

export const stopPatchColumns = (
  patch: StopPatch
): Record<string, string | number | null> => ({
  ...('kind' in patch ? { kind: patch.kind ?? null } : {}),
  ...('placeName' in patch ? { place_name: patch.placeName ?? null } : {}),
  ...('note' in patch ? { note: patch.note ?? null } : {}),
  ...('expense' in patch
    ? {
        expense_amount: patch.expense?.amount ?? null,
        expense_currency: patch.expense?.currency ?? null,
      }
    : {}),
  ...('fuel' in patch
    ? {
        fuel_liters: patch.fuel?.liters ?? null,
        fuel_total_amount: patch.fuel?.total?.amount ?? null,
        fuel_total_currency: patch.fuel?.total?.currency ?? null,
      }
    : {}),
})

const garageData = Schema.decodeUnknownOption(Schema.fromJsonString(GarageData))

export const garageFromRow = (row: GarageRow): GarageRecord | null =>
  Option.match(garageData(row.data_json), {
    onNone: () => null,
    onSome: (data) => ({
      id: row.id,
      bikeId: row.bike_id,
      editedAt: row.updated_at,
      data,
    }),
  })

export const bikeFromRow = (row: BikeRow): Bike => ({
  id: row.id,
  name: row.name,
  brand: row.brand,
  model: row.model,
  cc: row.cc,
  odometerKm: row.odometer_km,
  kmPerLiter: row.km_per_liter,
  fuelPricePerLiter: money(row.fuel_price_amount, row.fuel_price_currency),
  fuelUnit: row.fuel_unit === 'gallon' ? 'gallon' : 'liter',
  plate: row.plate,
  year: row.year,
  tankLiters: row.tank_liters,
})

export const bikeParams = (bike: Bike) => [
  bike.id,
  bike.name,
  bike.brand,
  bike.model,
  bike.cc,
  bike.odometerKm,
  bike.kmPerLiter,
  bike.fuelPricePerLiter?.amount ?? null,
  bike.fuelPricePerLiter?.currency ?? null,
  bike.fuelUnit,
  bike.plate,
  bike.year,
  bike.tankLiters,
]
