import { type FollowState, remainingM, type WayBack } from './follow.ts'
import type { RouteLine } from './line.ts'
import { GUIDE_TUNING } from './tuning.ts'

export const MANEUVER_KINDS = [
  'straight',
  'slightLeft',
  'left',
  'sharpLeft',
  'slightRight',
  'right',
  'sharpRight',
  'keepLeft',
  'keepRight',
  'uTurn',
  'roundabout',
  'ferry',
  'via',
  'arrive',
  'unknown',
] as const

export type ManeuverKind = (typeof MANEUVER_KINDS)[number]

export type RouteStep = {
  readonly kind: ManeuverKind
  readonly alongM: number
  readonly street: string | null
  readonly toward: string | null
  readonly exit: number | null
}

export type NextManeuver = RouteStep & { readonly distanceM: number }

export type NavigationPhase =
  | 'approaching'
  | 'onRoute'
  | 'wrongWay'
  | 'offRoute'
  | 'arrived'

export type NavigationState = {
  readonly phase: NavigationPhase
  readonly alongM: number
  readonly maneuver: NextManeuver | null
  readonly followedBy: RouteStep | null
  readonly remainingM: number
  readonly remainingS: number | null
  readonly back: (WayBack & { readonly turn: number | null }) | null
}

export type GuidedRoute = {
  readonly line: RouteLine
  readonly steps: readonly RouteStep[]
  readonly durationS: number | null
}

export const navigationOf = (
  route: GuidedRoute,
  progress: FollowState
): NavigationState => {
  const leftM = remainingM(route.line, progress)
  const onRoute = progress.phase === 'onRoute'
  const next = onRoute ? nextStep(route.steps, progress.alongM) : -1
  const step = route.steps[next]
  const after = route.steps[next + 1]
  return {
    phase: onRoute && progress.wrongWay ? 'wrongWay' : progress.phase,
    alongM: progress.alongM,
    maneuver:
      step === undefined
        ? null
        : { ...step, distanceM: Math.max(0, step.alongM - progress.alongM) },
    followedBy:
      step !== undefined &&
      after !== undefined &&
      after.alongM - step.alongM <= GUIDE_TUNING.chainedM
        ? after
        : null,
    remainingM: leftM,
    remainingS:
      route.durationS === null || route.line.lengthM === 0
        ? null
        : (route.durationS * leftM) / route.line.lengthM,
    back: progress.back && {
      ...progress.back,
      turn:
        progress.heading === null
          ? null
          : (progress.back.bearing - progress.heading + 360) % 360,
    },
  }
}

const nextStep = (steps: readonly RouteStep[], alongM: number) => {
  const ahead = steps.findIndex(
    (step) => step.alongM > alongM + GUIDE_TUNING.passedM
  )
  return ahead === -1 ? steps.length - 1 : ahead
}
