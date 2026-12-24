import type {
  RideGroup,
  RideGroupInput,
  RideGroupMember,
} from '@rodada/contracts'
import {
  type GpsSample,
  type GroupAlertState,
  initialOwnRide,
  stepGroupAlerts,
  stepOwnRide,
  stoppedSeconds,
} from '@rodada/core'
import { Option, Schema } from 'effect'
import { AppState } from 'react-native'
import { create } from 'zustand'
import { api } from '../lib/api'
import { onSamples } from '../recording/bus'
import { useRecorder } from '../recording/recorder'
import { getKv, setKv } from '../storage/db'
import { classifyError } from '../sync/errors'
import { notifyGone, notifyRider } from './group-alerts'
import { groupInfo, isSyncDue, Membership, nextStep } from './plan'

const GROUP_KEY = 'groups.current'

const RETRY_MS = 30_000

const TIMEOUT_MS = 20_000

const MembershipJson = Schema.fromJsonString(Membership)

const decodeMembership = Schema.decodeUnknownOption(MembershipJson)

const encodeMembership = Schema.encodeSync(MembershipJson)

const NO_MEMBERS: readonly RideGroupMember[] = []

export const useGroup = create(() => ({
  membership: null as Membership | null,
  members: NO_MEMBERS,
  receivedAt: 0,
  waiting: false,
  goneFrom: null as string | null,
}))

const sender = { busy: false, lastAt: 0, lastSentAt: 0 }

const retry: { timer: ReturnType<typeof setTimeout> | null } = { timer: null }

const tracker = {
  rideId: null as string | null,
  seenAt: 0,
  own: initialOwnRide,
  alerts: {} as GroupAlertState,
}

export const registerGroup = () => {
  const loaded = load().catch(() => undefined)
  onSamples((rideId, samples) => {
    track(rideId, samples)
    void loaded.then(syncGroup)
  })
  useRecorder.subscribe((state, previous) => {
    if (state.status === previous.status && state.ready === previous.ready)
      return
    if (state.ready && state.status === 'idle') resetTracker(null)
    void loaded.then(settle)
  })
  AppState.addEventListener('change', (next) => {
    if (next === 'active') void loaded.then(settle)
  })
}

export const resumeGroup = () => settle()

export const createGroup = async (id: string, input: RideGroupInput) =>
  enter(
    await withTimeout(
      api.groups.save.request({ params: { id }, payload: input })
    )
  )

export const joinGroup = async (code: string) =>
  enter(await withTimeout(api.groups.join.request({ payload: { code } })))

export const setGroupSharing = async (sharing: boolean) => {
  const membership = useGroup.getState().membership
  if (!membership) return
  sender.lastAt = 0
  await save({ ...membership, sharing })
  await settle()
  await syncGroup()
}

export const exitGroup = async (exit: 'leave' | 'end') => {
  const membership = useGroup.getState().membership
  if (!membership) return
  if (membership.exit === null) await save({ ...membership, exit })
  await settle()
}

export const removeRider = async (memberId: string) => {
  const membership = useGroup.getState().membership
  if (!membership) return
  await withTimeout(
    api.groups.removeMember.request({
      params: { id: membership.id, memberId },
    })
  )
  useGroup.setState((state) => ({
    members: state.members.filter((member) => member.id !== memberId),
  }))
}

export const dismissGone = () => useGroup.setState({ goneFrom: null })

export const syncGroup = async () => {
  const membership = useGroup.getState().membership
  const ready = useRecorder.getState().ready || tracker.own.last !== null
  if (!membership || !ready || sender.busy) return
  if (!isSyncDue(membership, sender.lastAt, Date.now())) return
  sender.busy = true
  sender.lastAt = Date.now()
  await exchange(membership, membership.sharing && isRecording())
    .catch(() => undefined)
    .finally(() => {
      sender.busy = false
    })
}

const load = async () => {
  const saved = await getKv(GROUP_KEY)
  if (saved === null) return
  useGroup.setState({ membership: Option.getOrNull(decodeMembership(saved)) })
  await settle()
}

const save = async (membership: Membership | null) => {
  useGroup.setState(
    membership ? { membership } : { membership, members: NO_MEMBERS }
  )
  await setKv(GROUP_KEY, membership && encodeMembership(membership))
}

const enter = async (group: RideGroup) => {
  const previous = useGroup.getState().membership
  sender.lastAt = 0
  tracker.alerts = {}
  useGroup.setState({
    members: group.members,
    receivedAt: Date.now(),
    waiting: false,
    goneFrom: null,
  })
  await save({
    ...groupInfo(group),
    sharing: true,
    published: previous?.id === group.id && previous.published,
    exit: null,
  })
  void syncGroup()
}

const current = (membership: Membership) => {
  const now = useGroup.getState().membership
  return now?.id === membership.id && now.me === membership.me ? now : null
}

const exchange = async (membership: Membership, visible: boolean) => {
  if (visible && !membership.published)
    await save({ ...membership, published: true })
  const allowed = current(membership)
  if (!allowed || allowed.exit !== null) return null
  const position =
    visible && allowed.sharing && isRecording() ? ownPosition() : null
  const sentAt = Math.max(Date.now(), sender.lastSentAt + 1)
  sender.lastSentAt = sentAt
  const result = await withTimeout(
    api.groups.sync.request({
      params: { id: membership.id },
      payload: { sentAt, position },
    })
  ).then(
    (group) => ({ group, failure: null }),
    (error: unknown) => ({ group: null, failure: classifyError(error) })
  )
  const latest = current(membership)
  if (!latest || latest.exit !== null) return result.failure
  if (result.failure === 'missing') {
    await vanish(latest)
    return null
  }
  if (result.group === null) {
    useGroup.setState({ waiting: true })
    return result.failure
  }
  useGroup.setState({
    members: result.group.members,
    receivedAt: Date.now(),
    waiting: false,
  })
  const erased = position === null && sentAt === sender.lastSentAt
  const next = {
    ...latest,
    ...groupInfo(result.group),
    published: erased ? false : latest.published,
  }
  if (encodeMembership(next) !== encodeMembership(latest)) await save(next)
  if (isRecording()) await warn(result.group)
  return null
}

const settle = async () => {
  if (retry.timer) clearTimeout(retry.timer)
  retry.timer = null
  const membership = useGroup.getState().membership
  if (!membership) return
  const step = nextStep(membership, useRecorder.getState(), Date.now())
  if (step === 'keep') return
  if (step === 'forget') return vanish(membership)
  const failure =
    step === 'hide'
      ? await exchange(membership, false)
      : await exit(membership, step)
  if (failure === null || failure === 'unauthorized') return
  if (!current(membership)) return
  if (retry.timer) clearTimeout(retry.timer)
  retry.timer = setTimeout(() => void settle(), RETRY_MS)
}

const exit = async (membership: Membership, step: 'leave' | 'end') => {
  const { id, me } = membership
  const failure = await withTimeout(
    step === 'end'
      ? api.groups.end.request({ params: { id } })
      : api.groups.removeMember.request({ params: { id, memberId: me } })
  ).then(() => null, classifyError)
  if (failure !== null && failure !== 'missing') return failure
  if (current(membership)) await save(null)
  return null
}

const vanish = async (membership: Membership) => {
  await save(null)
  if (membership.exit !== null) return
  useGroup.setState({ goneFrom: membership.name })
  if (isRecording()) await notifyGone(membership.name).catch(() => undefined)
}

const warn = async (group: RideGroup) => {
  const step = stepGroupAlerts(
    tracker.alerts,
    group.members.filter((member) => member.id !== group.me),
    tracker.own
  )
  tracker.alerts = step.state
  await Promise.all(step.alerts.map(notifyRider)).catch(() => undefined)
}

const isRecording = () => {
  const recorder = useRecorder.getState()
  return recorder.ready ? recorder.status !== 'idle' : tracker.own.last !== null
}

const ownPosition = () => {
  const last = tracker.own.last
  return (
    last && {
      lat: last.lat,
      lon: last.lon,
      at: tracker.seenAt,
      stoppedS: stoppedSeconds(tracker.own),
    }
  )
}

const track = (rideId: string, samples: readonly GpsSample[]) => {
  if (tracker.rideId !== rideId) resetTracker(rideId)
  tracker.own = samples.reduce(stepOwnRide, tracker.own)
  tracker.seenAt = Date.now()
}

const resetTracker = (rideId: string | null) => {
  tracker.rideId = rideId
  tracker.own = initialOwnRide
  tracker.alerts = {}
}

const withTimeout = <T>(request: Promise<T>) =>
  Promise.race([
    request,
    new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('group-timeout')), TIMEOUT_MS)
    }),
  ])
