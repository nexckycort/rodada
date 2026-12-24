import { Schema } from 'effect'
import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import {
  Cursor,
  EpochMillis,
  InvalidCursor,
  literalsWithFallback,
  PageQuery,
  Uuid,
} from '../../schema.ts'
import { Authentication } from '../auth/contract.ts'
import { Bike } from '../bikes/contract.ts'
import { GarageEntry } from '../garage/contract.ts'

export const SyncEntity = literalsWithFallback(
  ['bike', 'ride', 'garage'],
  'unknown'
)
export type SyncEntity = typeof SyncEntity.Type

export const RideVersion = Schema.Struct({
  editedAt: EpochMillis,
  photos: Schema.Array(Schema.Struct({ id: Uuid, stopId: Uuid })),
})
export type RideVersion = typeof RideVersion.Type

export const SyncChange = Schema.Struct({
  entity: SyncEntity,
  id: Uuid,
  deleted: Schema.Boolean,
  bike: Schema.NullOr(Bike),
  garage: Schema.NullOr(GarageEntry),
  ride: Schema.NullOr(RideVersion),
})
export type SyncChange = typeof SyncChange.Type

export const SyncChanges = Schema.Struct({
  data: Schema.Array(SyncChange),
  cursor: Schema.NullOr(Cursor),
  hasMore: Schema.Boolean,
})
export type SyncChanges = typeof SyncChanges.Type

export const SyncApi = HttpApiGroup.make('sync')
  .add(
    HttpApiEndpoint.get('changes', '/api/sync/changes', {
      query: PageQuery,
      success: SyncChanges,
      error: InvalidCursor,
    })
  )
  .middleware(Authentication)
