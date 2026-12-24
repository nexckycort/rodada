import { Schema } from 'effect'
import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { EpochMillis, Uuid } from '../../schema.ts'
import { Authentication } from '../auth/contract.ts'

const Lat = Schema.Finite.check(Schema.isBetween({ minimum: -90, maximum: 90 }))

const Lon = Schema.Finite.check(
  Schema.isBetween({ minimum: -180, maximum: 180 })
)

const Seconds = Schema.Int.check(Schema.isGreaterThanOrEqualTo(0))

const ShortText = Schema.String.check(
  Schema.isTrimmed(),
  Schema.isMinLength(1),
  Schema.isMaxLength(60)
)

export const MeetingPoint = Schema.Struct({
  name: ShortText,
  position: Schema.NullOr(Schema.Struct({ lat: Lat, lon: Lon })),
})
export type MeetingPoint = typeof MeetingPoint.Type

export const RideGroupInput = Schema.Struct({
  name: ShortText,
  meetingPoint: Schema.NullOr(MeetingPoint),
})
export type RideGroupInput = typeof RideGroupInput.Type

export const RideGroupMember = Schema.Struct({
  id: Uuid,
  name: Schema.String,
  organizer: Schema.Boolean,
  position: Schema.NullOr(
    Schema.Struct({ lat: Lat, lon: Lon, ageS: Seconds, stoppedS: Seconds })
  ),
})
export type RideGroupMember = typeof RideGroupMember.Type

export const RideGroup = Schema.Struct({
  id: Uuid,
  name: Schema.String,
  meetingPoint: Schema.NullOr(MeetingPoint),
  code: Schema.String,
  url: Schema.String,
  expiresAt: EpochMillis,
  me: Uuid,
  members: Schema.Array(RideGroupMember),
})
export type RideGroup = typeof RideGroup.Type

export const RideGroupSync = Schema.Struct({
  sentAt: EpochMillis,
  position: Schema.NullOr(
    Schema.Struct({ lat: Lat, lon: Lon, at: EpochMillis, stoppedS: Seconds })
  ),
})
export type RideGroupSync = typeof RideGroupSync.Type

export class RideGroupNotFound extends Schema.TaggedError<RideGroupNotFound>()(
  'RideGroupNotFound',
  {},
  { httpApiStatus: 404 }
) {}

export class NotGroupOrganizer extends Schema.TaggedError<NotGroupOrganizer>()(
  'NotGroupOrganizer',
  {},
  { httpApiStatus: 403 }
) {}

export class RideGroupFull extends Schema.TaggedError<RideGroupFull>()(
  'RideGroupFull',
  {},
  { httpApiStatus: 409 }
) {}

export class TooManyCodeAttempts extends Schema.TaggedError<TooManyCodeAttempts>()(
  'TooManyCodeAttempts',
  {},
  { httpApiStatus: 429 }
) {}

const Params = { id: Uuid }

export const GroupsApi = HttpApiGroup.make('groups')
  .add(
    HttpApiEndpoint.put('save', '/api/groups/:id', {
      params: Params,
      payload: RideGroupInput,
      success: RideGroup,
      error: [RideGroupNotFound, NotGroupOrganizer],
    })
  )
  .add(
    HttpApiEndpoint.post('join', '/api/groups/join', {
      payload: Schema.Struct({
        code: Schema.String.check(Schema.isMaxLength(32)),
      }),
      success: RideGroup,
      error: [RideGroupNotFound, RideGroupFull, TooManyCodeAttempts],
    })
  )
  .add(
    HttpApiEndpoint.post('sync', '/api/groups/:id/sync', {
      params: Params,
      payload: RideGroupSync,
      success: RideGroup,
      error: RideGroupNotFound,
    })
  )
  .add(
    HttpApiEndpoint.delete(
      'removeMember',
      '/api/groups/:id/members/:memberId',
      {
        params: { id: Uuid, memberId: Uuid },
        error: [RideGroupNotFound, NotGroupOrganizer],
      }
    )
  )
  .add(
    HttpApiEndpoint.delete('end', '/api/groups/:id', {
      params: Params,
      error: [RideGroupNotFound, NotGroupOrganizer],
    })
  )
  .middleware(Authentication)
