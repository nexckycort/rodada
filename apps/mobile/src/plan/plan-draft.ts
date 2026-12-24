import type { CurveLevel, PlanRouteInput } from '@rodada/contracts'
import type { LatLon } from '@rodada/core'

export const TRIPS = ['oneWay', 'roundTrip', 'loop'] as const
export type Trip = (typeof TRIPS)[number]

export const CURVE_LEVELS = [
  'direct',
  'curvy',
  'veryCurvy',
] as const satisfies readonly CurveLevel[]

export const AVOIDABLE = ['unpaved', 'tolls', 'highways'] as const

export const LOOP_DISTANCES_M = [50_000, 100_000, 150_000, 250_000] as const

export const MAX_STOPS = 10

export type PlanStop = LatLon & {
  readonly id: string
  readonly name: string | null
}

export type PlanDraft = {
  readonly origin: LatLon | null
  readonly trip: Trip
  readonly stops: readonly PlanStop[]
  readonly loopM: number
  readonly variant: number
  readonly curves: CurveLevel
  readonly avoid: PlanRouteInput['avoid']
}

export const EMPTY_DRAFT: PlanDraft = {
  origin: null,
  trip: 'oneWay',
  stops: [],
  loopM: LOOP_DISTANCES_M[1],
  variant: 0,
  curves: 'curvy',
  avoid: { unpaved: true, tolls: false, highways: false },
}

export const addStop = (draft: PlanDraft, stop: PlanStop): PlanDraft =>
  draft.stops.length >= MAX_STOPS ||
  draft.stops.some((other) => other.id === stop.id)
    ? draft
    : { ...draft, stops: [...draft.stops, stop] }

export const removeStop = (draft: PlanDraft, id: string): PlanDraft => ({
  ...draft,
  stops: draft.stops.filter((stop) => stop.id !== id),
})

export const tapMap = (
  draft: PlanDraft,
  point: LatLon,
  located: boolean
): PlanDraft => {
  const needsOrigin = draft.origin === null && !located
  if (draft.trip === 'loop' || needsOrigin) return { ...draft, origin: point }
  return addStop(draft, {
    ...point,
    id: `${point.lat},${point.lon}`,
    name: null,
  })
}

export const planInput = (
  draft: PlanDraft,
  here: LatLon | null,
  language: PlanRouteInput['language']
): PlanRouteInput | null => {
  const origin = draft.origin ?? here
  if (origin === null) return null
  if (draft.trip !== 'loop' && draft.stops.length === 0) return null
  return {
    origin: coordinate(origin),
    trip:
      draft.trip === 'loop'
        ? { type: 'loop', distanceM: draft.loopM, variant: draft.variant }
        : { type: draft.trip, stops: draft.stops.map(coordinate) },
    curves: draft.curves,
    avoid: draft.avoid,
    language,
  }
}

const coordinate = (point: LatLon) => ({ lat: point.lat, lon: point.lon })
