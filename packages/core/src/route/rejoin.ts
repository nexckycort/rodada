import type { LatLon } from '../model.ts'
import { type FollowState, initialFollow } from './follow.ts'
import {
  bearingDeg,
  bestMatch,
  pointAt,
  type RouteLine,
  routeLine,
} from './line.ts'
import type { GuidedRoute, ManeuverKind, RouteStep } from './navigate.ts'
import { GUIDE_TUNING } from './tuning.ts'

export type Detour = {
  readonly points: readonly LatLon[]
  readonly steps: readonly RouteStep[]
  readonly durationS: number
}

export const rejoinPoint = (
  route: GuidedRoute,
  progress: FollowState
): (LatLon & { readonly alongM: number }) | null => {
  if (progress.back === null) return null
  const fromM = Math.max(progress.alongM, progress.back.alongM)
  const stop = route.steps.find(
    (step) => step.kind === 'via' && step.alongM > progress.alongM
  )
  const alongM = Math.min(
    route.line.lengthM,
    stop?.alongM ?? Infinity,
    fromM +
      Math.min(
        GUIDE_TUNING.rejoinM.max,
        Math.max(
          GUIDE_TUNING.rejoinM.min,
          progress.back.distanceM * GUIDE_TUNING.rejoinDetour
        )
      )
  )
  const point = pointAt(route.line, alongM)
  return point && { ...point, alongM }
}

export const spliceRoute = (
  route: GuidedRoute,
  detour: Detour,
  rejoinM: number
): GuidedRoute => {
  const leg = routeLine(detour.points, false)
  const isStop = route.steps.some(
    (step) => step.kind === 'via' && step.alongM === rejoinM
  )
  const join = isStop
    ? { legM: leg.lengthM, routeM: rejoinM }
    : joinOf(route.line, leg, rejoinM)
  const rest = route.line.points.filter(
    (_, index) => (route.line.alongM[index] ?? 0) > join.routeM
  )
  const joint = pointAt(route.line, join.routeM)
  const line = routeLine(
    [
      ...leg.points.filter((_, index) => (leg.alongM[index] ?? 0) < join.legM),
      ...(joint === null ? [] : [joint]),
      ...rest,
    ],
    false
  )
  const restM = Math.max(0, route.line.lengthM - join.routeM)
  const startM = line.lengthM - restM
  const turn = turnAt(line, startM)
  return {
    line,
    steps: [
      ...detour.steps.filter(
        (step) => step.kind !== 'arrive' && step.alongM < join.legM
      ),
      ...(turn === null || restM === 0
        ? []
        : [{ kind: turn, alongM: startM, ...UNNAMED }]),
      ...route.steps
        .filter((step) => step.alongM >= join.routeM || step.kind === 'arrive')
        .map((step) => ({
          ...step,
          alongM: step.alongM - join.routeM + startM,
        })),
    ],
    durationS:
      route.durationS === null
        ? null
        : (detour.durationS * join.legM) / Math.max(1, leg.lengthM) +
          (route.durationS * restM) / Math.max(1, route.line.lengthM),
  }
}

export const resumeOn = (
  line: RouteLine,
  progress: FollowState
): FollowState | null => {
  if (progress.last === null) return null
  const match = bestMatch(line, progress.last, {
    fromM: 0,
    toM: GUIDE_TUNING.resumeAheadM,
  })
  if (match === null || match.distanceM > GUIDE_TUNING.resumeWithinM)
    return null
  return {
    ...initialFollow,
    phase: 'onRoute',
    alongM: match.alongM,
    lateralM: match.distanceM,
    heading: progress.heading,
    last: progress.last,
    matched: progress.last,
    anchor: progress.anchor,
  }
}

const UNNAMED = { street: null, toward: null, exit: null }

const joinOf = (route: RouteLine, leg: RouteLine, rejoinM: number) => {
  const join = { legM: leg.lengthM, routeM: rejoinM }
  for (let index = leg.points.length - 2; index > 0; index--) {
    const point = leg.points[index]
    const legM = leg.alongM[index] ?? 0
    if (point === undefined) break
    const match = bestMatch(route, point, {
      fromM: join.routeM,
      toM: join.routeM + (join.legM - legM) * 1.1 + GUIDE_TUNING.sameRoadM,
    })
    if (
      match === null ||
      match.distanceM > GUIDE_TUNING.sameRoadM ||
      match.alongM - join.routeM < (join.legM - legM) / 2
    )
      break
    join.legM = legM
    join.routeM = match.alongM
  }
  return join
}

const turnAt = (line: RouteLine, alongM: number): ManeuverKind | null => {
  const at = pointAt(line, alongM)
  const before = pointAt(line, Math.max(0, alongM - GUIDE_TUNING.bearingStepM))
  const after = pointAt(
    line,
    Math.min(line.lengthM, alongM + GUIDE_TUNING.bearingStepM)
  )
  if (at === null || before === null || after === null) return null
  const turn =
    ((bearingDeg(at, after) - bearingDeg(before, at) + 540) % 360) - 180
  const angle = Math.abs(turn)
  if (angle < GUIDE_TUNING.straightDeg) return null
  if (angle > GUIDE_TUNING.uTurnDeg) return 'uTurn'
  const side = turn < 0 ? 'Left' : 'Right'
  if (angle < GUIDE_TUNING.slightDeg) return `slight${side}`
  if (angle > GUIDE_TUNING.sharpDeg) return `sharp${side}`
  return turn < 0 ? 'left' : 'right'
}
