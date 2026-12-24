import { MeetingPoint, type RideGroup } from '@rodada/contracts'
import { Schema } from 'effect'

export const SYNC_EVERY_MS = 15_000

export const Membership = Schema.Struct({
  id: Schema.String,
  me: Schema.String,
  name: Schema.String,
  meetingPoint: Schema.NullOr(MeetingPoint),
  code: Schema.String,
  url: Schema.String,
  expiresAt: Schema.Number,
  sharing: Schema.Boolean,
  published: Schema.Boolean,
  exit: Schema.NullOr(Schema.Literals(['leave', 'end'])),
})
export type Membership = typeof Membership.Type

export const groupInfo = (group: RideGroup) => ({
  id: group.id,
  me: group.me,
  name: group.name,
  meetingPoint: group.meetingPoint,
  code: group.code,
  url: group.url,
  expiresAt: group.expiresAt,
})

export const isSyncDue = (
  membership: Membership,
  lastSentAt: number,
  now: number
) =>
  membership.exit === null &&
  now < membership.expiresAt &&
  now - lastSentAt >= SYNC_EVERY_MS

export type GroupStep = 'keep' | 'hide' | 'leave' | 'end' | 'forget'

export const nextStep = (
  membership: Membership,
  recorder: { readonly ready: boolean; readonly status: string },
  now: number
): GroupStep => {
  if (now >= membership.expiresAt) return 'forget'
  if (membership.exit !== null) return membership.exit
  const finished = recorder.ready && recorder.status === 'idle'
  return membership.published && (finished || !membership.sharing)
    ? 'hide'
    : 'keep'
}

export type ShareState = 'on' | 'waiting' | 'off' | 'idle' | 'stopping'

export const shareState = (
  membership: Membership,
  context: { readonly recording: boolean; readonly waiting: boolean }
): ShareState => {
  if (membership.sharing && context.recording)
    return context.waiting ? 'waiting' : 'on'
  if (membership.published) return 'stopping'
  return membership.sharing ? 'idle' : 'off'
}
