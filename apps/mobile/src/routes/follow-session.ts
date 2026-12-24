import {
  type FollowEvent,
  type FollowState,
  type GpsSample,
  type GuidedRoute,
  initialFollow,
  routeLine,
  stepFollow,
} from '@rodada/core'
import type { SavedRoute } from './route-row'

const FORGET_AFTER_MS = 12 * 3_600_000

const LATE_MS = 60_000

export type FollowSession = GuidedRoute & {
  readonly route: SavedRoute
  readonly since: number
  readonly progress: FollowState
}

export const followSession = (
  route: SavedRoute,
  since: number
): FollowSession => ({
  route,
  line: routeLine(route.points, route.loose),
  steps: route.steps ?? [],
  durationS: route.plan?.durationS ?? null,
  since,
  progress: initialFollow,
})

export const advance = (
  session: FollowSession,
  samples: readonly GpsSample[],
  now: number
) =>
  samples.reduce<{ session: FollowSession; event: FollowEvent | null }>(
    (run, sample) => {
      if (sample.t < session.since) return run
      const step = stepFollow(run.session.line, run.session.progress, sample)
      return {
        session: { ...run.session, progress: step.state },
        event:
          step.event !== null && now - sample.t < LATE_MS
            ? step.event
            : run.event,
      }
    },
    { session, event: null }
  )

export const isForgotten = (since: number, recording: boolean, now: number) =>
  !recording && now - since > FORGET_AFTER_MS
