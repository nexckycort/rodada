import type { NavigationState, RouteStep } from '@rodada/core'
import type { Strings } from '@rodada/i18n'
import type { Guidance } from '../guidance/guidance-store'
import { maneuverText, wayBackText } from '../guidance/guidance-text'
import {
  formatClock,
  formatDistance,
  formatSpeed,
  type UnitSystem,
} from '../i18n/format'
import type { RecorderState } from '../recording/recorder'
import { roadDistance } from '../routes/distance-text'
import type { FollowSession } from '../routes/follow-session'
import { followText } from '../routes/follow-text'
import { type CarDistance, carDistance } from './distance'

const CLOSE_M = 300

const MOVING_MPS = 2

const MINUTE_MS = 60_000

type Step = {
  readonly kind: RouteStep['kind']
  readonly exit: number | null
  readonly cue: string
  readonly road: string | null
}

type Trip = {
  readonly destination: string
  readonly searching: boolean
  readonly turn: {
    readonly step: Step
    readonly distance: CarDistance
    readonly reachesAt: number
    readonly next: Step | null
    readonly notice: string
    readonly close: boolean
  } | null
  readonly remaining: CarDistance
  readonly remainingS: number | null
  readonly arrivesAt: number | null
}

type Message = { readonly title: string; readonly text: string | null }

export type CarSnapshot = {
  readonly view: {
    readonly status: 'loading' | 'idle' | 'recording' | 'paused' | 'finishing'
    readonly following: boolean
    readonly message: Message | null
    readonly trip: Trip | null
  }
  readonly stats: readonly { readonly label: string; readonly value: string }[]
  readonly position: {
    readonly lat: number
    readonly lon: number
    readonly heading: number | null
  } | null
}

export type CarInput = {
  readonly recorder: Pick<
    RecorderState,
    'ready' | 'status' | 'phase' | 'live' | 'lastSample' | 'gpsLost'
  >
  readonly guidance: Guidance
  readonly session: Pick<FollowSession, 'line' | 'progress' | 'route'> | null
  readonly testing: boolean
  readonly now: number
}

export type CarTexts = {
  readonly strings: Strings
  readonly locale: string
  readonly units: UnitSystem
}

export const carSnapshot = (input: CarInput, texts: CarTexts): CarSnapshot => {
  const status = statusOf(input.recorder)
  return {
    view: {
      status,
      following: input.session !== null,
      message: messageOf(input, texts),
      trip: tripOf(input, texts),
    },
    stats:
      status === 'recording' || status === 'paused'
        ? statsOf(input, status === 'paused', texts)
        : [],
    position: positionOf(input),
  }
}

const statusOf = ({ ready, status, phase }: CarInput['recorder']) => {
  if (!ready) return 'loading'
  if (status !== 'recording') return status
  return phase === 'paused' ? 'paused' : 'recording'
}

const isBlind = ({ recorder, testing }: CarInput) =>
  recorder.status === 'recording' && recorder.gpsLost && !testing

const messageOf = (input: CarInput, texts: CarTexts): Message | null => {
  const { strings, locale, units } = texts
  const { recorder, guidance, session } = input
  if (recorder.status === 'finishing')
    return { title: strings.rides.record.status.finishing, text: null }
  if (isBlind(input)) return { title: strings.recording.gpsLost, text: null }
  if (session === null) return null
  const distance = (meters: number) => roadDistance(meters, locale, units)
  const { navigation, recalculation } = guidance
  if (navigation?.phase === 'offRoute')
    return {
      title: navigation.back
        ? wayBackText(navigation.back, distance, strings)
        : strings.guidance.left,
      text: recalculationText(recalculation, strings.guidance),
    }
  return {
    title: followText(
      session,
      recorder.live.avgMovingKmh,
      distance,
      strings.routes
    ),
    text: null,
  }
}

const recalculationText = (
  recalculation: Guidance['recalculation'],
  texts: Strings['guidance']
) => {
  if (recalculation === 'idle') return null
  if (recalculation === 'asking') return texts.recalculating
  return texts.notRecalculated[recalculation]
}

const tripOf = (input: CarInput, texts: CarTexts): Trip | null => {
  const { navigation, arrivesAt, recalculation } = input.guidance
  if (
    navigation === null ||
    input.session === null ||
    navigation.phase === 'arrived'
  )
    return null
  const { remainingM, remainingS } = navigation
  return {
    destination: input.session.route.name,
    searching: recalculation === 'asking',
    turn: isBlind(input) ? null : turnOf(navigation, input.now, texts),
    remaining: carDistance(remainingM, texts.units),
    remainingS: remainingS === null ? null : Math.ceil(remainingS / 60) * 60,
    arrivesAt:
      navigation.phase !== 'onRoute' || arrivesAt === null
        ? null
        : toMinute(arrivesAt),
  }
}

const turnOf = (
  navigation: NavigationState,
  now: number,
  { strings, locale, units }: CarTexts
): Trip['turn'] => {
  const { phase, maneuver, followedBy, remainingM, remainingS } = navigation
  if (phase !== 'onRoute' || maneuver === null) return null
  const step = stepOf(maneuver, strings.guidance)
  const inS =
    remainingS === null || remainingM === 0
      ? 0
      : (remainingS * maneuver.distanceM) / remainingM
  return {
    step,
    distance: carDistance(maneuver.distanceM, units),
    reachesAt: toMinute(now + inS * 1000),
    next: followedBy && stepOf(followedBy, strings.guidance),
    notice: `${roadDistance(maneuver.distanceM, locale, units)} · ${step.cue}`,
    close: maneuver.distanceM < CLOSE_M,
  }
}

const stepOf = (step: RouteStep, texts: Strings['guidance']): Step => ({
  kind: step.kind,
  exit: step.exit,
  cue: maneuverText(step, texts),
  road: step.toward ?? step.street,
})

const statsOf = (
  input: CarInput,
  paused: boolean,
  { strings, locale, units }: CarTexts
) => {
  const { live } = input.recorder
  return [
    paused
      ? { label: strings.car.ride, value: strings.recording.paused }
      : {
          label: strings.rides.record.speed,
          value: isBlind(input)
            ? strings.replay.noSpeed
            : formatSpeed(live.currentKmh, locale, units, 0),
        },
    { label: strings.car.time, value: formatClock(live.elapsedS) },
    {
      label: strings.rides.record.distance,
      value: formatDistance(live.distanceM, locale, units),
    },
  ]
}

const positionOf = ({ recorder, session, testing }: CarInput) => {
  if (testing && session?.progress.last) {
    const { lat, lon } = session.progress.last
    return { lat, lon, heading: session.progress.heading }
  }
  const sample = recorder.status === 'recording' ? recorder.lastSample : null
  return (
    sample && {
      lat: sample.lat,
      lon: sample.lon,
      heading: (sample.speed ?? 0) >= MOVING_MPS ? sample.heading : null,
    }
  )
}

const toMinute = (at: number) => Math.round(at / MINUTE_MS) * MINUTE_MS
