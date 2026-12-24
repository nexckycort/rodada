import type { RouteCurves } from './curves.ts'

export type CurvePreference = 'direct' | 'curvy' | 'veryCurvy'

export type RouteCandidate = {
  readonly distanceM: number
  readonly durationS: number
  readonly curves: RouteCurves
  readonly repeated: number
  readonly unwanted: number
}

const TASTE = {
  direct: { maxDetour: 1, detourCost: 0, curves: 0 },
  curvy: { maxDetour: 1.8, detourCost: 20, curves: 0.5 },
  veryCurvy: { maxDetour: 2.6, detourCost: 8, curves: 1 },
} as const satisfies Record<CurvePreference, object>

const REPEATED_COST = 100
const DISTANCE_COST = 100
const UNWANTED_COST = 200

export const chooseRoute = <Candidate extends RouteCandidate>(
  candidates: readonly Candidate[],
  preference: CurvePreference
): Candidate | null => {
  const taste = TASTE[preference]
  const fastestS = Math.min(...candidates.map((route) => route.durationS))
  return cheapest(
    candidates.filter((route) => route.durationS <= fastestS * taste.maxDetour),
    (route) =>
      taste.detourCost * (route.durationS / fastestS - 1) +
      REPEATED_COST * route.repeated +
      UNWANTED_COST * route.unwanted -
      route.curves.score
  )
}

export const chooseLoop = <Candidate extends RouteCandidate>(
  candidates: readonly Candidate[],
  targetM: number,
  preference: CurvePreference
): Candidate | null =>
  cheapest(
    candidates,
    (route) =>
      DISTANCE_COST * Math.abs(route.distanceM / targetM - 1) +
      REPEATED_COST * route.repeated +
      UNWANTED_COST * route.unwanted -
      TASTE[preference].curves * route.curves.score
  )

const cheapest = <Candidate>(
  candidates: readonly Candidate[],
  costOf: (candidate: Candidate) => number
): Candidate | null =>
  candidates.reduce<{ candidate: Candidate | null; cost: number }>(
    (best, candidate) => {
      const cost = costOf(candidate)
      return cost < best.cost ? { candidate, cost } : best
    },
    { candidate: null, cost: Infinity }
  ).candidate
