import { Schema } from 'effect'
import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { EpochMillis, Uuid } from '../../schema.ts'
import { Authentication } from '../auth/contract.ts'
import { LivePosition } from '../live/contract.ts'

export const MAX_EMERGENCY_CONTACTS = 5

const ContactEmail = Schema.String.check(
  Schema.isMaxLength(254),
  Schema.isPattern(/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/)
)

const Recipients = {
  emails: Schema.Array(ContactEmail).check(
    Schema.isMinLength(1),
    Schema.isMaxLength(MAX_EMERGENCY_CONTACTS)
  ),
  language: Schema.Literals(['es', 'en']),
}

export const EmergencyInput = Schema.Struct({
  ...Recipients,
  happenedAt: EpochMillis,
  position: Schema.NullOr(LivePosition),
})
export type EmergencyInput = typeof EmergencyInput.Type

export const EmergencyClear = Schema.Struct(Recipients)
export type EmergencyClear = typeof EmergencyClear.Type

export const EmergencyReceipt = Schema.Struct({
  sent: Schema.Int,
  limited: Schema.Int,
  failed: Schema.Int,
})
export type EmergencyReceipt = typeof EmergencyReceipt.Type

export class EmergencyNotFound extends Schema.TaggedError<EmergencyNotFound>()(
  'EmergencyNotFound',
  {},
  { httpApiStatus: 404 }
) {}

export class EmergencyTooOld extends Schema.TaggedError<EmergencyTooOld>()(
  'EmergencyTooOld',
  {},
  { httpApiStatus: 422 }
) {}

export class EmergencyLimitReached extends Schema.TaggedError<EmergencyLimitReached>()(
  'EmergencyLimitReached',
  {},
  { httpApiStatus: 429 }
) {}

export class EmergencyUnavailable extends Schema.TaggedError<EmergencyUnavailable>()(
  'EmergencyUnavailable',
  {},
  { httpApiStatus: 503 }
) {}

const Params = { id: Uuid }

export const EmergencyApi = HttpApiGroup.make('emergency')
  .add(
    HttpApiEndpoint.put('alert', '/api/emergency/:id', {
      params: Params,
      payload: EmergencyInput,
      success: EmergencyReceipt,
      error: [
        EmergencyNotFound,
        EmergencyTooOld,
        EmergencyLimitReached,
        EmergencyUnavailable,
      ],
    })
  )
  .add(
    HttpApiEndpoint.put('allClear', '/api/emergency/:id/all-clear', {
      params: Params,
      payload: EmergencyClear,
      success: EmergencyReceipt,
      error: [EmergencyNotFound, EmergencyUnavailable],
    })
  )
  .middleware(Authentication)
