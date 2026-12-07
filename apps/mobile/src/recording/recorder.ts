import {
  type GpsSample,
  type LatLon,
  type LiveStats,
  liveStats,
  type PauseInterval,
  type RecorderPhase,
} from '@rodada/core'
import { randomUUID } from 'expo-crypto'
import { AppState, type NativeEventSubscription } from 'react-native'
import { create } from 'zustand'
import { getActiveBike } from '../storage/bikes'
import {
  closePause,
  createRide,
  discardRide,
  finishRide,
  isRideFinished,
  loadActiveRide,
  openPause,
  repairRecordings,
  samplesAfter,
} from '../storage/recording'
import { createSerialQueue } from '../storage/serial-queue'
import { onSamples } from './bus'
import {
  type Engine,
  ingest,
  insidePauses,
  isGpsLost,
  phaseOf,
  replay,
  startEngine,
} from './engine'
import {
  canTrackLocation,
  isRecordingTaskRunning,
  requestTrackingPermission,
  startLocationUpdates,
  stopLocationUpdates,
} from './location'
import { recoveryPlan } from './recovery'

export type RecorderStatus = 'idle' | 'recording' | 'finishing'

export type RecorderState = {
  readonly status: RecorderStatus
  readonly rideId: string | null
  readonly startedAt: number | null
  readonly phase: RecorderPhase
  readonly live: LiveStats
  readonly lastSample: GpsSample | null
  readonly track: readonly LatLon[]
  readonly gpsLost: boolean
  readonly ready: boolean
  start(): Promise<void>
  pause(): void
  resume(): void
  finish(): Promise<string>
  discard(): Promise<void>
}

export class LocationPermissionError extends Error {
  constructor() {
    super('location-permission-denied')
    this.name = 'LocationPermissionError'
  }
}

const TICK_MS = 1000
const POLL_MS = 4000

const EMPTY_LIVE: LiveStats = {
  distanceM: 0,
  elapsedS: 0,
  movingS: 0,
  currentKmh: 0,
  maxKmh: 0,
  avgMovingKmh: 0,
}

const IDLE = {
  status: 'idle',
  rideId: null,
  startedAt: null,
  phase: 'moving',
  live: EMPTY_LIVE,
  lastSample: null,
  track: [],
  gpsLost: false,
} as const

type Session = {
  rideId: string
  engine: Engine
  pauses: PauseInterval[]
  pausedSince: number | null
  lastSeenAt: number
  lastPollAt: number
  notifiedPhase: RecorderPhase
  dispose: () => void
}

const current: { session: Session | null } = { session: null }

const lifecycle = createSerialQueue()

const finishing: { current: Promise<string> | null } = { current: null }

export const useRecorder = create<RecorderState>()(() => ({
  ...IDLE,
  ready: false,
  start: () => lifecycle(startRide),
  pause: () => {
    const session = current.session
    if (!session || session.pausedSince !== null) return
    const at = Date.now()
    session.pausedSince = at
    void openPause(session.rideId, at).catch(() => undefined)
    publish()
  },
  resume: () => {
    const session = current.session
    if (!session || session.pausedSince === null) return
    const at = Date.now()
    session.pauses.push({ from: session.pausedSince, to: at })
    session.pausedSince = null
    void closePause(session.rideId, at).catch(() => undefined)
    publish()
  },
  finish: () => {
    if (finishing.current) return finishing.current
    const session = current.session
    if (!session) return Promise.reject(new Error('No active ride to finish'))
    const pending = lifecycle(() => finishSession(session)).finally(() => {
      finishing.current = null
    })
    finishing.current = pending
    return pending
  },
  discard: () =>
    lifecycle(async () => {
      const session = current.session
      if (!session) return
      useRecorder.setState({ status: 'finishing' })
      await stopLocationUpdates()
        .then(() => discardRide(session.rideId))
        .catch(async (error: unknown) => {
          await restoreRecording(session)
          throw error
        })
      detach()
    }),
}))

export const recoverActiveRide = () =>
  lifecycle(async () => {
    await recoverSession().catch(() => undefined)
    useRecorder.setState({ ready: true })
  })

const startRide = async () => {
  if (useRecorder.getState().status !== 'idle' || current.session) return
  useRecorder.setState({ ready: false })
  await createSession().finally(() => useRecorder.setState({ ready: true }))
}

const createSession = async () => {
  if (!(await requestTrackingPermission())) throw new LocationPermissionError()
  const id = randomUUID()
  const startedAt = Date.now()
  await createRide(id, startedAt, (await getActiveBike())?.id ?? null)
  attach({
    rideId: id,
    startedAt,
    engine: startEngine(startedAt),
    pauses: [],
    pausedSince: null,
  })
  await startLocationUpdates('moving').catch(async (error: unknown) => {
    detach()
    await discardRide(id).catch(() => undefined)
    throw error
  })
}

const finishSession = async (session: Session) => {
  useRecorder.setState({ status: 'finishing' })
  const failure = await stopLocationUpdates()
    .then(() => pullFromStorage(session))
    .then(() => finishRide(session.rideId, Date.now()))
    .then(
      () => null,
      (error: unknown) => ({ error })
    )
  if (failure && !(await isRideFinished(session.rideId).catch(() => false))) {
    await restoreRecording(session)
    throw failure.error
  }
  detach()
  return session.rideId
}

const restoreRecording = async (session: Session) => {
  if (current.session !== session) return
  useRecorder.setState({ status: 'recording' })
  await startLocationUpdates(
    phaseOf(session.engine, session.pausedSince !== null)
  ).catch(() => undefined)
}

const recoverSession = async () => {
  if (current.session) return
  await repairRecordings()
  const ride = await loadActiveRide()
  const plan = recoveryPlan({
    hasActiveRide: ride !== null,
    taskRunning: await isRecordingTaskRunning(),
    canTrack: await canTrackLocation(),
  })
  if (plan === 'stopOrphanTask') await stopLocationUpdates()
  if (!ride) return
  attach({
    rideId: ride.id,
    startedAt: ride.startedAt,
    engine: replay(ride.startedAt, ride.samples, ride.pauses),
    pauses: ride.pauses.filter((pause) => pause.from !== ride.openPause),
    pausedSince: ride.openPause,
  })
  if (plan === 'resumeAndRestartTask')
    await startLocationUpdates(useRecorder.getState().phase)
}

const attach = (input: {
  rideId: string
  startedAt: number
  engine: Engine
  pauses: PauseInterval[]
  pausedSince: number | null
}) => {
  const now = Date.now()
  const session: Session = {
    ...input,
    lastSeenAt: input.engine.lastSample ? now : input.startedAt,
    lastPollAt: now,
    notifiedPhase: phaseOf(input.engine, input.pausedSince !== null),
    dispose: () => undefined,
  }
  const unsubscribe = onSamples((rideId, samples) => {
    if (rideId === session.rideId) absorb(session, samples)
  })
  const ticker = setInterval(() => tick(session), TICK_MS)
  const appState: NativeEventSubscription = AppState.addEventListener(
    'change',
    (state) => {
      if (state === 'active') pullQuietly(session)
    }
  )
  session.dispose = () => {
    unsubscribe()
    clearInterval(ticker)
    appState.remove()
  }
  current.session = session
  useRecorder.setState({
    status: 'recording',
    rideId: input.rideId,
    startedAt: input.startedAt,
  })
  publish()
}

const detach = () => {
  current.session?.dispose()
  current.session = null
  useRecorder.setState(IDLE)
}

const tick = (session: Session) => {
  const now = Date.now()
  if (now - session.lastPollAt >= POLL_MS) pullQuietly(session)
  publish()
}

const pullQuietly = (session: Session) => {
  void pullFromStorage(session).catch(() => undefined)
}

const pullFromStorage = async (session: Session) => {
  session.lastPollAt = Date.now()
  absorb(
    session,
    await samplesAfter(session.rideId, session.engine.lastSample?.t ?? 0)
  )
}

const absorb = (session: Session, samples: readonly GpsSample[]) => {
  const fresh = samples.filter(
    (sample) => sample.t > (session.engine.lastSample?.t ?? 0)
  )
  if (fresh.length === 0 || current.session !== session) return
  session.engine = ingest(
    session.engine,
    fresh,
    (t) =>
      insidePauses(t, session.pauses) ||
      (session.pausedSince !== null && t >= session.pausedSince)
  )
  session.lastSeenAt = Date.now()
  publish()
}

const publish = () => {
  const session = current.session
  if (!session) return
  const now = Date.now()
  const phase = phaseOf(session.engine, session.pausedSince !== null)
  useRecorder.setState({
    phase,
    live: liveStats(session.engine.live, now),
    lastSample: session.engine.lastSample,
    track: session.engine.track,
    gpsLost: isGpsLost(session.lastSeenAt, now),
  })
  if (
    phase === session.notifiedPhase ||
    useRecorder.getState().status !== 'recording' ||
    AppState.currentState !== 'active'
  )
    return
  session.notifiedPhase = phase
  void startLocationUpdates(phase).catch(() => undefined)
}
