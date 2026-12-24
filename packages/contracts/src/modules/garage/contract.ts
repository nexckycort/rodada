import { Schema } from 'effect'
import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import {
  EpochMillis,
  InvalidCursor,
  Page,
  PageQuery,
  Uuid,
} from '../../schema.ts'
import { Authentication } from '../auth/contract.ts'
import { BikeNotFound, Money } from '../bikes/contract.ts'

const Text = (maxLength: number) =>
  Schema.NullOr(Schema.String.check(Schema.isMaxLength(maxLength)))
const Positive = Schema.Finite.check(Schema.isGreaterThan(0))
const Odometer = Schema.NullOr(
  Schema.Finite.check(Schema.isGreaterThanOrEqualTo(0))
)

export const IsoDay = Schema.String.check(
  Schema.isPattern(/^\d{4}-\d{2}-\d{2}$/)
)
export type IsoDay = typeof IsoDay.Type

export const Slug = Schema.String.check(
  Schema.isPattern(/^[a-z][a-z\d:-]{0,59}$/)
)

export const ServiceEntry = Schema.Struct({
  type: Schema.Literal('service'),
  kind: Slug,
  performedAt: EpochMillis,
  odometerKm: Odometer,
  cost: Schema.NullOr(Money),
  workshop: Text(120),
  note: Text(1000),
})
export type ServiceEntry = typeof ServiceEntry.Type

export const FuelEntry = Schema.Struct({
  type: Schema.Literal('fuel'),
  filledAt: EpochMillis,
  odometerKm: Odometer,
  liters: Positive,
  total: Schema.NullOr(Money),
  fullTank: Schema.Boolean,
  missedPrevious: Schema.Boolean,
  station: Text(120),
})
export type FuelEntry = typeof FuelEntry.Type

export const ExpenseEntry = Schema.Struct({
  type: Schema.Literal('expense'),
  category: Slug,
  spentAt: EpochMillis,
  amount: Money,
  note: Text(1000),
})
export type ExpenseEntry = typeof ExpenseEntry.Type

export const DocumentEntry = Schema.Struct({
  type: Schema.Literal('document'),
  kind: Slug,
  name: Text(80),
  expiresOn: IsoDay,
  cost: Schema.NullOr(Money),
  note: Text(1000),
})
export type DocumentEntry = typeof DocumentEntry.Type

export const PlanEntry = Schema.Struct({
  type: Schema.Literal('plan'),
  kind: Slug,
  name: Text(80),
  everyKm: Schema.NullOr(Positive),
  everyMonths: Schema.NullOr(
    Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 240 }))
  ),
  enabled: Schema.Boolean,
})
export type PlanEntry = typeof PlanEntry.Type

const entries = [
  ServiceEntry,
  FuelEntry,
  ExpenseEntry,
  DocumentEntry,
  PlanEntry,
] as const

export const GarageData = Schema.Union(entries)
export type GarageData = typeof GarageData.Type

const UnknownEntry = Schema.Struct({ type: Schema.String })

export const GarageInput = Schema.Struct({
  bikeId: Uuid,
  editedAt: EpochMillis,
  data: GarageData,
})
export type GarageInput = typeof GarageInput.Type

export const GarageEntry = Schema.Struct({
  id: Uuid,
  bikeId: Uuid,
  editedAt: EpochMillis,
  data: Schema.Union([...entries, UnknownEntry]),
})
export type GarageEntry = typeof GarageEntry.Type

export class GarageEntryNotFound extends Schema.TaggedError<GarageEntryNotFound>()(
  'GarageEntryNotFound',
  {},
  { httpApiStatus: 404 }
) {}

const Params = { id: Uuid }

export const GarageApi = HttpApiGroup.make('garage')
  .add(
    HttpApiEndpoint.get('list', '/api/bikes/:bikeId/garage', {
      params: { bikeId: Uuid },
      query: PageQuery,
      success: Page(GarageEntry),
      error: [BikeNotFound, InvalidCursor],
    })
  )
  .add(
    HttpApiEndpoint.put('upsert', '/api/garage/:id', {
      params: Params,
      payload: GarageInput,
      success: GarageEntry,
      error: [BikeNotFound, GarageEntryNotFound],
    })
  )
  .add(
    HttpApiEndpoint.delete('remove', '/api/garage/:id', {
      params: Params,
      error: GarageEntryNotFound,
    })
  )
  .middleware(Authentication)
