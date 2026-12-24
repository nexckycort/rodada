import { haversineM } from './geo.ts'
import type { GpsSample, LatLon } from './model.ts'
import { RIDE_TUNING } from './tuning.ts'

export const GROUP_TUNING = {
  stillRadiusM: 50,
  trailStepM: 100,
  trailPoints: 30,
  behindBaselineM: 500,
  lostAfterS: 120,
  stoppedAfterS: 120,
  alertStoppedS: 180,
  rearmStoppedS: 60,
  nearbyM: 300,
  alertBehindM: 2000,
  rearmBehindM: 1500,
} as const

export type OwnRide = {
  readonly last: GpsSample | null
  readonly still: (LatLon & { readonly since: number }) | null
  readonly trail: readonly LatLon[]
}

export const initialOwnRide: OwnRide = { last: null, still: null, trail: [] }

export const stepOwnRide = (state: OwnRide, sample: GpsSample): OwnRide => {
  if ((sample.accuracy ?? 0) > RIDE_TUNING.maxAccuracyM)
    return { ...state, last: sample }
  const { lat, lon } = sample
  const moved =
    state.still === null ||
    haversineM(state.still, sample) > GROUP_TUNING.stillRadiusM
  const previous = state.trail.at(-1)
  const advanced =
    previous === undefined ||
    haversineM(previous, sample) >= GROUP_TUNING.trailStepM
  return {
    last: sample,
    still: moved ? { lat, lon, since: sample.t } : state.still,
    trail: advanced
      ? [...state.trail, { lat, lon }].slice(-GROUP_TUNING.trailPoints)
      : state.trail,
  }
}

export const stoppedSeconds = (state: OwnRide) =>
  state.last && state.still
    ? Math.max(0, Math.round((state.last.t - state.still.since) / 1000))
    : 0

export type RiderPosition = LatLon & {
  readonly ageS: number
  readonly stoppedS: number
}

export type GroupRider = {
  readonly id: string
  readonly name: string
  readonly position: RiderPosition | null
}

export type RiderStatus =
  | { readonly kind: 'hidden' }
  | { readonly kind: 'riding' }
  | { readonly kind: 'lost'; readonly forS: number }
  | { readonly kind: 'stopped'; readonly forS: number }

export const riderStatus = (
  position: RiderPosition | null,
  elapsedS = 0
): RiderStatus => {
  if (position === null) return { kind: 'hidden' }
  const ageS = position.ageS + elapsedS
  if (ageS >= GROUP_TUNING.lostAfterS) return { kind: 'lost', forS: ageS }
  const forS = position.stoppedS + ageS
  return position.stoppedS >= GROUP_TUNING.stoppedAfterS
    ? { kind: 'stopped', forS }
    : { kind: 'riding' }
}

type Trigger = 'idle' | 'armed' | 'fired'

type RiderAlerts = { readonly stopped: Trigger; readonly behind: Trigger }

export type GroupAlertState = Readonly<Record<string, RiderAlerts>>

export type GroupAlert = {
  readonly id: string
  readonly name: string
} & (
  | { readonly kind: 'stopped'; readonly forS: number }
  | { readonly kind: 'behind'; readonly distanceM: number }
)

export const stepGroupAlerts = (
  state: GroupAlertState,
  riders: readonly GroupRider[],
  own: OwnRide
) => {
  const steps = riders.map((rider) =>
    stepRider(
      state[rider.id] ?? { stopped: 'idle', behind: 'idle' },
      rider,
      own
    )
  )
  return {
    state: Object.fromEntries(
      steps.map((step) => [step.id, step.alerts])
    ) satisfies GroupAlertState,
    alerts: steps.flatMap((step) => step.fired),
  }
}

const stepRider = (alerts: RiderAlerts, rider: GroupRider, own: OwnRide) => {
  const { id, name, position } = rider
  if (
    position === null ||
    own.last === null ||
    position.ageS >= GROUP_TUNING.lostAfterS
  )
    return { id, alerts, fired: [] }
  const distanceM = haversineM(own.last, position)
  const forS = position.stoppedS + position.ageS
  const stopped = nextTrigger(
    alerts.stopped,
    position.stoppedS < GROUP_TUNING.rearmStoppedS,
    position.stoppedS >= GROUP_TUNING.alertStoppedS &&
      distanceM > GROUP_TUNING.nearbyM
  )
  const behind = nextTrigger(
    alerts.behind,
    distanceM < GROUP_TUNING.rearmBehindM,
    distanceM > GROUP_TUNING.alertBehindM && isBehind(own, own.last, position)
  )
  const fired: GroupAlert[] = [
    ...(stopped === 'fired' && alerts.stopped === 'armed'
      ? [{ kind: 'stopped', id, name, forS } as const]
      : []),
    ...(behind === 'fired' && alerts.behind === 'armed'
      ? [{ kind: 'behind', id, name, distanceM } as const]
      : []),
  ]
  return { id, alerts: { stopped, behind }, fired }
}

const nextTrigger = (
  current: Trigger,
  rearm: boolean,
  fire: boolean
): Trigger => {
  if (rearm) return 'armed'
  return current === 'armed' && fire ? 'fired' : current
}

const isBehind = (own: OwnRide, here: LatLon, rider: LatLon) => {
  const before = own.trail.findLast(
    (point) => haversineM(point, here) >= GROUP_TUNING.behindBaselineM
  )
  return (
    before !== undefined && haversineM(rider, before) < haversineM(rider, here)
  )
}
