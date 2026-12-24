import { Schema } from 'effect'
import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import {
  EpochMillis,
  InvalidCursor,
  literalsWithFallback,
  Page,
  PageQuery,
  Uuid,
} from '../../schema.ts'
import { Authentication } from '../auth/contract.ts'
import { Money } from '../bikes/contract.ts'

const NonNegative = Schema.Finite.check(Schema.isGreaterThanOrEqualTo(0))

export const RideStats = Schema.Struct({
  distanceM: NonNegative,
  elapsedS: NonNegative,
  movingS: NonNegative,
  stoppedS: NonNegative,
  avgMovingKmh: NonNegative,
  avgTotalKmh: NonNegative,
  maxKmh: NonNegative,
  elevationGainM: NonNegative,
  elevationLossM: NonNegative,
  minAltM: Schema.NullOr(Schema.Finite),
  maxAltM: Schema.NullOr(Schema.Finite),
  stopCount: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
})
export type RideStats = typeof RideStats.Type

export const STOP_KINDS = [
  'fuel',
  'food',
  'meetup',
  'photo',
  'viewpoint',
  'toll',
  'breakdown',
  'other',
] as const

export const StopKind = literalsWithFallback(STOP_KINDS, 'unknown')
export type StopKind = typeof StopKind.Type

export const FuelFill = Schema.Struct({
  liters: Schema.Finite.check(Schema.isGreaterThan(0)),
  total: Schema.NullOr(Money),
})
export type FuelFill = typeof FuelFill.Type

export const Interval = Schema.Struct({ from: EpochMillis, to: EpochMillis })
export type Interval = typeof Interval.Type

const Text = (maxLength: number) =>
  Schema.NullOr(Schema.String.check(Schema.isMaxLength(maxLength)))

const stopFields = {
  id: Uuid,
  startedAt: EpochMillis,
  endedAt: EpochMillis,
  durationS: NonNegative,
  lat: Schema.Finite.check(Schema.isBetween({ minimum: -90, maximum: 90 })),
  lon: Schema.Finite.check(Schema.isBetween({ minimum: -180, maximum: 180 })),
  placeName: Text(200),
  note: Text(2000),
  expense: Schema.NullOr(Money),
  fuel: Schema.NullOr(FuelFill),
}

export const StopInput = Schema.Struct({
  ...stopFields,
  kind: Schema.NullOr(Schema.Literals(STOP_KINDS)),
})
export type StopInput = typeof StopInput.Type

export const StopPhoto = Schema.Struct({ id: Uuid, url: Schema.String })
export type StopPhoto = typeof StopPhoto.Type

export const Stop = Schema.Struct({
  ...stopFields,
  kind: Schema.NullOr(StopKind),
  photos: Schema.Array(StopPhoto),
})
export type Stop = typeof Stop.Type

const summaryFields = {
  title: Schema.String.check(Schema.isMaxLength(120)),
  bikeId: Schema.NullOr(Uuid),
  startedAt: EpochMillis,
  endedAt: EpochMillis,
  editedAt: EpochMillis,
  stats: RideStats,
}

export const RideInput = Schema.Struct({
  ...summaryFields,
  track: Schema.String.check(Schema.isMaxLength(8_000_000)),
  pauses: Schema.Array(Interval).check(Schema.isMaxLength(10_000)),
  crop: Schema.NullOr(Interval),
  stops: Schema.Array(StopInput).check(Schema.isMaxLength(1_000)),
})
export type RideInput = typeof RideInput.Type

export const RideSummary = Schema.Struct({
  id: Uuid,
  ...summaryFields,
  updatedAt: EpochMillis,
})
export type RideSummary = typeof RideSummary.Type

export const Ride = Schema.Struct({
  ...RideSummary.fields,
  track: Schema.String,
  pauses: Schema.Array(Interval),
  crop: Schema.NullOr(Interval),
  stops: Schema.Array(Stop),
})
export type Ride = typeof Ride.Type

export const TotalsRange = Schema.Literals(['week', 'month', 'year', 'all'])
export type TotalsRange = typeof TotalsRange.Type

export const TimeZone = Schema.String.check(
  Schema.isPattern(/^[A-Za-z][A-Za-z0-9_+-]*(?:\/[A-Za-z0-9_+-]+)*$/),
  Schema.isMaxLength(64)
)

export const TotalsQuery = Schema.Struct({
  range: TotalsRange,
  timeZone: Schema.optionalKey(TimeZone),
})
export type TotalsQuery = typeof TotalsQuery.Type

export const RideTotals = Schema.Struct({
  range: TotalsRange,
  since: Schema.NullOr(EpochMillis),
  rideCount: Schema.Int,
  distanceM: Schema.Finite,
  elapsedS: Schema.Finite,
  movingS: Schema.Finite,
  elevationGainM: Schema.Finite,
  maxKmh: Schema.Finite,
})
export type RideTotals = typeof RideTotals.Type

export class RideNotFound extends Schema.TaggedError<RideNotFound>()(
  'RideNotFound',
  {},
  { httpApiStatus: 404 }
) {}

const RideParams = { id: Uuid }

export const RidesApi = HttpApiGroup.make('rides')
  .add(
    HttpApiEndpoint.get('list', '/api/rides', {
      query: PageQuery,
      success: Page(RideSummary),
      error: InvalidCursor,
    })
  )
  .add(
    HttpApiEndpoint.get('totals', '/api/rides/totals', {
      query: TotalsQuery,
      success: RideTotals,
    })
  )
  .add(
    HttpApiEndpoint.get('get', '/api/rides/:id', {
      params: RideParams,
      success: Ride,
      error: RideNotFound,
    })
  )
  .add(
    HttpApiEndpoint.put('upsert', '/api/rides/:id', {
      params: RideParams,
      payload: RideInput,
      success: Ride,
      error: RideNotFound,
    })
  )
  .add(
    HttpApiEndpoint.delete('remove', '/api/rides/:id', {
      params: RideParams,
      error: RideNotFound,
    })
  )
  .middleware(Authentication)
