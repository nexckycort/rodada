import type { GpsSample } from '@rodada/core'
import { Option, Schema } from 'effect'
import { create } from 'zustand'
import { onSamples } from '../recording/bus'
import { useRecorder } from '../recording/recorder'
import { ACTIVE_RIDE_KEY, getKv, setKv } from '../storage/db'
import { getRoute } from '../storage/planned-routes'
import { samplesAfter } from '../storage/recording'
import { createSerialQueue } from '../storage/serial-queue'
import { announce, clearAnnouncement } from './follow-alerts'
import {
  advance,
  type FollowSession,
  followSession,
  isForgotten,
} from './follow-session'

const FOLLOW_KEY = 'follow.route'

const decodeSaved = Schema.decodeUnknownOption(
  Schema.fromJsonString(
    Schema.Struct({ routeId: Schema.String, since: Schema.Finite })
  )
)

export const useFollow = create(() => ({
  session: null as FollowSession | null,
}))

const queue = createSerialQueue()

const testDrive = { active: false }

export const setTestDrive = (active: boolean) => {
  testDrive.active = active
}

export const isTestDrive = () => testDrive.active

export const followTestDrive = (sample: GpsSample) =>
  queue(() => absorb([sample]))

export const registerFollow = () => {
  quietly(load)
  onSamples((_, samples) => {
    if (!testDrive.active) quietly(() => absorb(samples))
  })
  useRecorder.subscribe((state, previous) => {
    if (previous.status === 'finishing' && state.status === 'idle')
      quietly(clear)
  })
}

export const startFollowing = (routeId: string) =>
  queue(async () => {
    const route = await getRoute(routeId)
    if (route === null) throw new Error('route-not-found')
    const since = Date.now()
    await setKv(FOLLOW_KEY, JSON.stringify({ routeId, since }))
    useFollow.setState({ session: followSession(route, since) })
  })

export const reroute = (
  from: FollowSession,
  change: (session: FollowSession) => FollowSession | null
) =>
  queue(async () => {
    const { session } = useFollow.getState()
    if (session?.line !== from.line || session.progress.phase !== 'offRoute')
      return false
    const next = change(session)
    if (next === null) return false
    useFollow.setState({ session: next })
    return true
  })

export const stopFollowing = () => queue(clear)

const quietly = (task: () => Promise<void>) => {
  void queue(task).catch(() => undefined)
}

const clear = async () => {
  useFollow.setState({ session: null })
  await setKv(FOLLOW_KEY, null)
  await clearAnnouncement()
}

const load = async () => {
  const saved = Option.getOrNull(decodeSaved(await getKv(FOLLOW_KEY)))
  if (saved === null) return
  const rideId = await getKv(ACTIVE_RIDE_KEY)
  const route = isForgotten(saved.since, rideId !== null, Date.now())
    ? null
    : await getRoute(saved.routeId)
  if (route === null) return clear()
  const session = followSession(route, saved.since)
  const ridden =
    rideId === null ? [] : await samplesAfter(rideId, saved.since - 1)
  useFollow.setState({
    session: advance(session, ridden, Date.now()).session,
  })
}

const absorb = async (samples: readonly GpsSample[]) => {
  const { session } = useFollow.getState()
  if (session === null) return
  const next = advance(session, samples, Date.now())
  useFollow.setState({ session: next.session })
  if (next.event === null || useRecorder.getState().phase === 'paused') return
  await announce(next.event, session.route.name)
}
