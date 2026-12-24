import { Schema } from 'effect'
import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { EpochMillis, Uuid } from '../../schema.ts'
import { Authentication } from '../auth/contract.ts'

export const LivePosition = Schema.Struct({
  lat: Schema.Finite.check(Schema.isBetween({ minimum: -90, maximum: 90 })),
  lon: Schema.Finite.check(Schema.isBetween({ minimum: -180, maximum: 180 })),
  at: EpochMillis,
})
export type LivePosition = typeof LivePosition.Type

export const LiveShare = Schema.Struct({
  id: Uuid,
  url: Schema.String,
  expiresAt: EpochMillis,
})
export type LiveShare = typeof LiveShare.Type

export class LiveShareNotFound extends Schema.TaggedError<LiveShareNotFound>()(
  'LiveShareNotFound',
  {},
  { httpApiStatus: 404 }
) {}

const Params = { id: Uuid }

export const LiveApi = HttpApiGroup.make('live')
  .add(
    HttpApiEndpoint.put('start', '/api/live/:id', {
      params: Params,
      success: LiveShare,
      error: LiveShareNotFound,
    })
  )
  .add(
    HttpApiEndpoint.put('move', '/api/live/:id/position', {
      params: Params,
      payload: LivePosition,
      error: LiveShareNotFound,
    })
  )
  .add(
    HttpApiEndpoint.delete('stop', '/api/live/:id', {
      params: Params,
      error: LiveShareNotFound,
    })
  )
  .middleware(Authentication)
