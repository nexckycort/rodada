import { Schema } from 'effect'
import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import {
  EpochMillis,
  InvalidCursor,
  literalsWithFallback,
  Page,
  PageQuery,
} from '../../schema.ts'
import { Authentication } from '../auth/contract.ts'
import { BikeNotFound } from '../bikes/contract.ts'

export const MaintenanceKind = literalsWithFallback(
  ['oil', 'general-inspection', 'chain', 'tires', 'battery', 'vehicle-tax'],
  'other'
)
export type MaintenanceKind = typeof MaintenanceKind.Type

export const MaintenanceInput = Schema.Struct({
  kind: MaintenanceKind,
  performedAt: EpochMillis,
  odometerKm: Schema.NullOr(
    Schema.Finite.check(Schema.isGreaterThanOrEqualTo(0))
  ),
  note: Schema.NullOr(Schema.String.check(Schema.isMaxLength(500))),
})
export type MaintenanceInput = typeof MaintenanceInput.Type

export const MaintenanceRecord = Schema.Struct({
  id: Schema.String,
  bikeId: Schema.String,
  ...MaintenanceInput.fields,
  createdAt: EpochMillis,
})
export type MaintenanceRecord = typeof MaintenanceRecord.Type

export const MaintenanceList = Page(MaintenanceRecord)

const Params = { bikeId: Schema.String, id: Schema.String }

export const MaintenanceApi = HttpApiGroup.make('maintenance')
  .add(
    HttpApiEndpoint.put('upsert', '/api/bikes/:bikeId/maintenance/:id', {
      params: Params,
      payload: MaintenanceInput,
      success: MaintenanceRecord,
      error: BikeNotFound,
    })
  )
  .add(
    HttpApiEndpoint.get('list', '/api/bikes/:bikeId/maintenance', {
      params: { bikeId: Schema.String },
      query: PageQuery,
      success: MaintenanceList,
      error: [BikeNotFound, InvalidCursor],
    })
  )
  .add(
    HttpApiEndpoint.delete('remove', '/api/bikes/:bikeId/maintenance/:id', {
      params: Params,
      error: BikeNotFound,
    })
  )
  .middleware(Authentication)
