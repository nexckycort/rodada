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

export const FineKind = literalsWithFallback(['ticket', 'penalty'], 'unknown')
export type FineKind = typeof FineKind.Type

export const Fine = Schema.Struct({
  id: Schema.String,
  kind: FineKind,
  status: Schema.NullOr(Schema.String),
  overdue: Schema.Boolean,
  amount: Schema.Number,
  issuedOn: Schema.NullOr(Schema.String),
  authority: Schema.NullOr(Schema.String),
  infractions: Schema.Array(
    Schema.Struct({ code: Schema.String, description: Schema.String })
  ),
})
export type Fine = typeof Fine.Type

export const FinesSummary = Schema.Struct({
  count: Schema.Int,
  total: Schema.Number,
  overdueCount: Schema.Int,
  overdueTotal: Schema.Number,
  checkedAt: Schema.NullOr(EpochMillis),
})
export type FinesSummary = typeof FinesSummary.Type

export class FinesUnavailable extends Schema.TaggedError<FinesUnavailable>()(
  'FinesUnavailable',
  {},
  { httpApiStatus: 503 }
) {}

export class PlateRequired extends Schema.TaggedError<PlateRequired>()(
  'PlateRequired',
  {},
  { httpApiStatus: 422 }
) {}

const BikeIdParams = { id: Schema.String }

export const FinesApi = HttpApiGroup.make('fines')
  .add(
    HttpApiEndpoint.get('summary', '/api/bikes/:id/fines/summary', {
      params: BikeIdParams,
      success: FinesSummary,
      error: [BikeNotFound, FinesUnavailable],
    })
  )
  .add(
    HttpApiEndpoint.get('list', '/api/bikes/:id/fines', {
      params: BikeIdParams,
      query: PageQuery,
      success: Page(Fine),
      error: [BikeNotFound, InvalidCursor, FinesUnavailable],
    })
  )
  .add(
    HttpApiEndpoint.post('refresh', '/api/bikes/:id/fines/refresh', {
      params: BikeIdParams,
      success: FinesSummary,
      error: [BikeNotFound, PlateRequired, FinesUnavailable],
    })
  )
  .middleware(Authentication)
