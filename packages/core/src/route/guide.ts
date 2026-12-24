import type {
  NavigationPhase,
  NavigationState,
  NextManeuver,
  RouteStep,
} from './navigate.ts'
import { GUIDE_TUNING } from './tuning.ts'

export type ManeuverStage = 'far' | 'near' | 'now'

export type GuideCue =
  | {
      readonly type: 'maneuver'
      readonly stage: ManeuverStage
      readonly maneuver: NextManeuver
      readonly followedBy: RouteStep | null
    }
  | { readonly type: 'joined' | 'left' | 'returned' | 'wrongWay' | 'arrived' }

export type GuideVoice = {
  readonly phase: NavigationPhase
  readonly alongM: number
  readonly said: { readonly alongM: number; readonly urgency: number } | null
}

const URGENCY = { far: 1, near: 2, now: 3 } as const

export const guideVoice = (
  navigation: Pick<NavigationState, 'phase' | 'alongM'>
): GuideVoice => ({
  phase: navigation.phase,
  alongM: navigation.alongM,
  said: null,
})

export const stepGuide = (
  voice: GuideVoice,
  navigation: NavigationState,
  speedMps: number
): { readonly voice: GuideVoice; readonly cue: GuideCue | null } => {
  const wentBack =
    navigation.alongM < voice.alongM - GUIDE_TUNING.backwardsM ||
    navigation.phase === 'offRoute'
  const now: GuideVoice = {
    phase: navigation.phase,
    alongM: wentBack
      ? navigation.alongM
      : Math.max(voice.alongM, navigation.alongM),
    said: wentBack ? null : voice.said,
  }
  const change = phaseCue(voice.phase, navigation.phase)
  if (change !== null) return { voice: now, cue: change }
  if (navigation.phase !== 'onRoute' || navigation.maneuver === null)
    return { voice: now, cue: null }
  const { maneuver, followedBy } = navigation
  const stage = stageAt(maneuver.distanceM, speedMps)
  if (
    stage === null ||
    !isWorthSaying(maneuver, stage) ||
    isSaid(now, maneuver, stage)
  )
    return { voice: now, cue: null }
  return {
    voice: {
      ...now,
      said:
        followedBy === null || stage === 'far'
          ? { alongM: maneuver.alongM, urgency: URGENCY[stage] }
          : stage === 'now'
            ? { alongM: followedBy.alongM, urgency: URGENCY.near }
            : { alongM: maneuver.alongM, urgency: URGENCY.near },
    },
    cue: {
      type: 'maneuver',
      stage,
      maneuver,
      followedBy: stage === 'far' ? null : followedBy,
    },
  }
}

const phaseCue = (
  before: NavigationPhase,
  after: NavigationPhase
): GuideCue | null => {
  if (before === after) return null
  if (after === 'offRoute') return { type: 'left' }
  if (after === 'wrongWay' || after === 'arrived') return { type: after }
  if (after === 'onRoute' && before === 'approaching') return { type: 'joined' }
  if (after === 'onRoute' && before === 'offRoute') return { type: 'returned' }
  return null
}

const isWorthSaying = (maneuver: NextManeuver, stage: ManeuverStage) =>
  maneuver.kind !== 'arrive' &&
  (stage === 'near' ||
    (maneuver.kind !== 'straight' && maneuver.kind !== 'unknown'))

const isSaid = (
  voice: GuideVoice,
  maneuver: NextManeuver,
  stage: ManeuverStage
) =>
  voice.said !== null &&
  (maneuver.alongM < voice.said.alongM ||
    (maneuver.alongM === voice.said.alongM &&
      URGENCY[stage] <= voice.said.urgency))

const stageAt = (distanceM: number, speedMps: number): ManeuverStage | null => {
  const within = (
    seconds: number,
    limits: { readonly min: number; readonly max: number }
  ) => distanceM <= clamp(speedMps * seconds, limits.min, limits.max)
  if (within(GUIDE_TUNING.nowS, GUIDE_TUNING.nowM)) return 'now'
  if (within(GUIDE_TUNING.nearS, GUIDE_TUNING.nearM)) return 'near'
  return within(GUIDE_TUNING.farS, GUIDE_TUNING.farM) ? 'far' : null
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value))
