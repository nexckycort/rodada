import { haversineM } from '../geo.ts'
import type { GpsSample, LatLon } from '../model.ts'
import {
  angleBetween,
  bearingDeg,
  bestMatch,
  passesNear,
  type RouteLine,
  type RouteMatch,
} from './line.ts'
import { ROUTE_TUNING } from './tuning.ts'

export type FollowPhase = 'approaching' | 'onRoute' | 'offRoute' | 'arrived'

export type FollowEvent =
  | 'joined'
  | 'left'
  | 'returned'
  | 'wrongWay'
  | 'arrived'

export type WayBack = LatLon & {
  readonly alongM: number
  readonly distanceM: number
  readonly bearing: number
}

type Fix = LatLon & { readonly t: number }

export type FollowState = {
  readonly phase: FollowPhase
  readonly alongM: number
  readonly lateralM: number | null
  readonly back: WayBack | null
  readonly wrongWay: boolean
  readonly heading: number | null
  readonly last: Fix | null
  readonly matched: Fix | null
  readonly anchor: LatLon | null
  readonly leaving: { readonly from: Fix; readonly samples: number } | null
  readonly returning: number
  readonly opposedM: number
}

export type FollowStep = {
  readonly state: FollowState
  readonly event: FollowEvent | null
}

export const initialFollow: FollowState = {
  phase: 'approaching',
  alongM: 0,
  lateralM: null,
  back: null,
  wrongWay: false,
  heading: null,
  last: null,
  matched: null,
  anchor: null,
  leaving: null,
  returning: 0,
  opposedM: 0,
}

export const stepFollow = (
  line: RouteLine,
  state: FollowState,
  sample: GpsSample
): FollowStep => {
  const accuracy = sample.accuracy ?? ROUTE_TUNING.unknownAccuracyM
  if (
    accuracy > ROUTE_TUNING.maxAccuracyM ||
    (state.last !== null && sample.t <= state.last.t)
  )
    return { state, event: null }
  const located = locate(state, sample)
  if (state.phase === 'arrived') return { state: located, event: null }
  if (state.phase === 'onRoute')
    return stay(line, located, sample, accuracy, movedM(state, sample))
  return enter(line, located, sample, accuracy)
}

export const remainingM = (line: RouteLine, state: FollowState) =>
  state.phase === 'arrived' ? 0 : Math.max(0, line.lengthM - state.alongM)

const movedM = (state: FollowState, sample: GpsSample) =>
  state.last === null ? 0 : haversineM(state.last, sample)

const locate = (state: FollowState, sample: GpsSample): FollowState => {
  const fix = { t: sample.t, lat: sample.lat, lon: sample.lon }
  if (
    sample.heading !== null &&
    (sample.speed ?? 0) >= ROUTE_TUNING.headingMinMps
  )
    return { ...state, last: fix, anchor: fix, heading: sample.heading }
  if (state.anchor === null) return { ...state, last: fix, anchor: fix }
  if (haversineM(state.anchor, fix) < ROUTE_TUNING.headingStepM)
    return { ...state, last: fix }
  return {
    ...state,
    last: fix,
    anchor: fix,
    heading: bearingDeg(state.anchor, fix),
  }
}

const enter = (
  line: RouteLine,
  state: FollowState,
  sample: GpsSample,
  accuracy: number
): FollowStep => {
  const passes = passesNear(
    line,
    sample,
    enterLimitM(line, accuracy),
    (match) => (line.loose ? true : isAligned(state.heading, match))
  )
  const found =
    state.phase === 'approaching'
      ? firstPass(preferForward(passes, state.heading))
      : nextPass(preferForward(passes, state.heading), state.alongM)
  if (found === null || state.returning + 1 < ROUTE_TUNING.returnSamples) {
    const back = wayBack(line, sample, state)
    return {
      state: {
        ...state,
        back,
        lateralM: back?.distanceM ?? null,
        returning: found === null ? 0 : state.returning + 1,
      },
      event: null,
    }
  }
  return {
    state: matchedAt(state, found),
    event: state.phase === 'approaching' ? 'joined' : 'returned',
  }
}

const stay = (
  line: RouteLine,
  state: FollowState,
  sample: GpsSample,
  accuracy: number,
  moved: number
): FollowStep => {
  const matched = state.matched ?? sample
  const gapS = (sample.t - matched.t) / 1000
  const travelled = haversineM(matched, sample)
  const match = bestMatch(
    line,
    sample,
    {
      fromM: Math.max(0, state.alongM - travelled - ROUTE_TUNING.windowSlackM),
      toM: Math.min(
        line.lengthM,
        state.alongM +
          ROUTE_TUNING.windowSlackM +
          Math.max(
            travelled * ROUTE_TUNING.windowDetour,
            Math.min(gapS, ROUTE_TUNING.gapS) * ROUTE_TUNING.windowMaxMps
          )
      ),
    },
    (candidate) => headingPenalty(line, state.heading, candidate)
  )
  if (
    match === null ||
    (!line.loose && match.distanceM > ROUTE_TUNING.offBaseM + accuracy)
  )
    return drift(line, state, sample, accuracy, gapS)
  return settle(line, matchedAt(state, match), match, sample, accuracy, moved)
}

const drift = (
  line: RouteLine,
  state: FollowState,
  sample: GpsSample,
  accuracy: number,
  gapS: number
): FollowStep => {
  const leaving = {
    from: state.leaving?.from ?? {
      t: sample.t,
      lat: sample.lat,
      lon: sample.lon,
    },
    samples: (state.leaving?.samples ?? 0) + 1,
  }
  const elsewhere =
    gapS > ROUTE_TUNING.gapS || leaving.samples >= ROUTE_TUNING.returnSamples
      ? nextPass(
          passesNear(line, sample, enterLimitM(line, accuracy), (match) =>
            isForward(state.heading, match)
          ),
          state.alongM
        )
      : null
  if (elsewhere !== null)
    return { state: matchedAt(state, elsewhere), event: null }
  const left =
    leaving.samples >= ROUTE_TUNING.leaveSamples &&
    sample.t - leaving.from.t >= ROUTE_TUNING.leaveAfterS * 1000 &&
    haversineM(leaving.from, sample) >= ROUTE_TUNING.leaveMovedM
  if (!left) return { state: { ...state, leaving }, event: null }
  const back = wayBack(line, sample, state)
  return {
    state: {
      ...state,
      phase: 'offRoute',
      leaving: null,
      returning: 0,
      opposedM: 0,
      wrongWay: false,
      back,
      lateralM: back?.distanceM ?? null,
    },
    event: 'left',
  }
}

const settle = (
  line: RouteLine,
  state: FollowState,
  match: RouteMatch,
  sample: GpsSample,
  accuracy: number,
  moved: number
): FollowStep => {
  if (hasArrived(line, state, match, sample))
    return {
      state: { ...state, phase: 'arrived', wrongWay: false, opposedM: 0 },
      event: 'arrived',
    }
  if (line.loose || state.heading === null) return { state, event: null }
  const angle = angleBetween(state.heading, match.bearing)
  if (angle < ROUTE_TUNING.alignedDeg)
    return { state: { ...state, opposedM: 0, wrongWay: false }, event: null }
  if (angle <= ROUTE_TUNING.opposedDeg) return { state, event: null }
  const opposedM =
    state.opposedM + (moved < ROUTE_TUNING.movingStepM ? 0 : moved)
  if (opposedM < ROUTE_TUNING.opposedM)
    return { state: { ...state, opposedM }, event: null }
  const otherWay = nextPass(
    passesNear(line, sample, enterLimitM(line, accuracy), (candidate) =>
      isForward(state.heading, candidate)
    ),
    state.alongM
  )
  if (otherWay !== null)
    return { state: matchedAt(state, otherWay), event: null }
  return {
    state: { ...state, opposedM, wrongWay: true },
    event: state.wrongWay ? null : 'wrongWay',
  }
}

const hasArrived = (
  line: RouteLine,
  state: FollowState,
  match: RouteMatch,
  sample: GpsSample
) => {
  const end = line.points.at(-1)
  if (end === undefined || state.wrongWay) return false
  return line.loose
    ? haversineM(end, sample) <= ROUTE_TUNING.looseArriveM &&
        line.lengthM - match.alongM <= ROUTE_TUNING.looseArriveM
    : line.lengthM - match.alongM <= ROUTE_TUNING.arriveM
}

const matchedAt = (state: FollowState, match: RouteMatch): FollowState => ({
  ...state,
  phase: 'onRoute',
  alongM: match.alongM,
  lateralM: match.distanceM,
  matched: state.last,
  back: null,
  leaving: null,
  returning: 0,
  ...(Math.abs(match.alongM - state.alongM) > ROUTE_TUNING.opposedM ||
  state.phase !== 'onRoute'
    ? { opposedM: 0, wrongWay: false }
    : null),
})

const wayBack = (
  line: RouteLine,
  position: LatLon,
  state: FollowState
): WayBack | null => {
  const match = bestMatch(line, position, {
    fromM: state.phase === 'approaching' ? 0 : state.alongM,
    toM: line.lengthM,
  })
  return (
    match && {
      lat: match.lat,
      lon: match.lon,
      alongM: match.alongM,
      distanceM: match.distanceM,
      bearing: bearingDeg(position, match),
    }
  )
}

const enterLimitM = (line: RouteLine, accuracy: number) =>
  line.loose
    ? ROUTE_TUNING.looseOnM
    : ROUTE_TUNING.onBaseM + Math.min(accuracy, ROUTE_TUNING.onMaxAccuracyM)

const headingPenalty = (
  line: RouteLine,
  heading: number | null,
  match: RouteMatch
) => {
  if (heading === null || line.loose) return 0
  return (
    (ROUTE_TUNING.headingPenaltyM * angleBetween(heading, match.bearing)) / 180
  )
}

const isForward = (heading: number | null, match: RouteMatch) =>
  heading === null ||
  angleBetween(heading, match.bearing) < ROUTE_TUNING.alignedDeg

const isAligned = (heading: number | null, match: RouteMatch) =>
  isForward(heading, match) ||
  (heading !== null &&
    angleBetween(heading, match.bearing) > ROUTE_TUNING.opposedDeg)

const preferForward = (
  passes: readonly RouteMatch[],
  heading: number | null
) => {
  const forward = passes.filter((match) => isForward(heading, match))
  return forward.length > 0 ? forward : passes
}

const firstPass = (passes: readonly RouteMatch[]) => passes[0] ?? null

const nextPass = (passes: readonly RouteMatch[], alongM: number) =>
  passes.reduce<RouteMatch | null>(
    (best, match) =>
      best === null || jumpCost(match, alongM) < jumpCost(best, alongM)
        ? match
        : best,
    null
  )

const jumpCost = (match: RouteMatch, alongM: number) =>
  match.alongM >= alongM ? match.alongM - alongM : (alongM - match.alongM) * 2
