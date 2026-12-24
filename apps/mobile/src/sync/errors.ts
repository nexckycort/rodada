import { ApiDefect } from '@rodada/api-client'
import { Predicate, Schema } from 'effect'
import { HttpClientError } from 'effect/http'

export type ErrorKind =
  | 'offline'
  | 'unauthorized'
  | 'missing'
  | 'invalid'
  | 'failed'

const MISSING = [
  'RideNotFound',
  'StopNotFound',
  'BikeNotFound',
  'GarageEntryNotFound',
  'PhotoNotFound',
  'LiveShareNotFound',
  'RideGroupNotFound',
]

export const classifyError = (error: unknown): ErrorKind => {
  if (HttpClientError.isHttpClientError(error))
    return error.reason._tag === 'TransportError' ? 'offline' : 'failed'
  if (error instanceof ApiDefect)
    return Predicate.hasProperty(error.cause, 'status') ? 'failed' : 'offline'
  if (Schema.isSchemaError(error)) return 'invalid'
  if (Predicate.isTagged(error, 'Unauthorized')) return 'unauthorized'
  if (Predicate.isTagged(error, 'InvalidRequest')) return 'invalid'
  if (MISSING.some((tag) => Predicate.isTagged(error, tag))) return 'missing'
  return 'failed'
}
