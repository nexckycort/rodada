import { Schema } from 'effect'
import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { EpochMillis, Uuid } from '../../schema.ts'
import { Authentication } from '../auth/contract.ts'

export const Money = Schema.Struct({
  amount: Schema.Finite,
  currency: Schema.String.check(Schema.isPattern(/^[A-Z]{3}$/)),
})
export type Money = typeof Money.Type

export const FuelUnit = Schema.Literals(['liter', 'gallon'])
export type FuelUnit = typeof FuelUnit.Type

const Label = (maxLength: number) =>
  Schema.NullOr(Schema.String.check(Schema.isMaxLength(maxLength)))

export const BikeInput = Schema.Struct({
  name: Schema.String.check(Schema.isMinLength(1), Schema.isMaxLength(80)),
  brand: Label(80),
  model: Label(80),
  cc: Schema.NullOr(
    Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 5000 }))
  ),
  odometerKm: Schema.Finite.check(Schema.isGreaterThanOrEqualTo(0)),
  kmPerLiter: Schema.NullOr(Schema.Finite.check(Schema.isGreaterThan(0))),
  fuelPricePerLiter: Schema.NullOr(Money),
  fuelUnit: FuelUnit,
  plate: Label(10),
  year: Schema.NullOr(
    Schema.Int.check(Schema.isBetween({ minimum: 1900, maximum: 2100 }))
  ),
  tankLiters: Schema.NullOr(Schema.Finite.check(Schema.isGreaterThan(0))),
})
export type BikeInput = typeof BikeInput.Type

export const Bike = Schema.Struct({
  id: Uuid,
  ...BikeInput.fields,
  updatedAt: EpochMillis,
})
export type Bike = typeof Bike.Type

export const BikeList = Schema.Struct({ data: Schema.Array(Bike) })
export type BikeList = typeof BikeList.Type

export class BikeNotFound extends Schema.TaggedError<BikeNotFound>()(
  'BikeNotFound',
  {},
  { httpApiStatus: 404 }
) {}

const BikeParams = { id: Uuid }

export const BikesApi = HttpApiGroup.make('bikes')
  .add(HttpApiEndpoint.get('list', '/api/bikes', { success: BikeList }))
  .add(
    HttpApiEndpoint.put('upsert', '/api/bikes/:id', {
      params: BikeParams,
      payload: BikeInput,
      success: Bike,
      error: BikeNotFound,
    })
  )
  .add(
    HttpApiEndpoint.delete('remove', '/api/bikes/:id', {
      params: BikeParams,
      error: BikeNotFound,
    })
  )
  .middleware(Authentication)
