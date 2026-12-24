import type { PlanRouteInput } from '@rodada/contracts'
import { type NavigationPhase, rejoinPoint } from '@rodada/core'
import { Predicate } from 'effect'
import type { FollowSession } from '../routes/follow-session'
import { classifyError } from '../sync/errors'

const FIRST_WAIT_MS = 10_000

const LONGEST_WAIT_MS = 120_000

const STEADY_MS = 60_000

const ACCOUNT_WAIT_MS = 600_000

export type Attempts = {
  readonly tries: number
  readonly nextAt: number
  readonly steadySince: number | null
}

export type RecalculationFailure =
  | 'offline'
  | 'account'
  | 'limit'
  | 'noRoute'
  | 'unavailable'

export const NO_ATTEMPTS: Attempts = { tries: 0, nextAt: 0, steadySince: null }

export const isDue = (
  attempts: Attempts,
  phase: NavigationPhase,
  now: number
) => phase === 'offRoute' && now >= attempts.nextAt

export const afterAttempt = (
  attempts: Attempts,
  now: number,
  atLeastMs = 0
): Attempts => ({
  tries: attempts.tries + 1,
  nextAt:
    now +
    Math.max(
      atLeastMs,
      Math.min(LONGEST_WAIT_MS, FIRST_WAIT_MS * 2 ** attempts.tries)
    ),
  steadySince: null,
})

export const settled = (
  attempts: Attempts,
  phase: NavigationPhase,
  now: number
): Attempts => {
  if (phase !== 'onRoute') return { ...attempts, steadySince: null }
  if (attempts.steadySince === null) return { ...attempts, steadySince: now }
  return now - attempts.steadySince >= STEADY_MS ? NO_ATTEMPTS : attempts
}

export const detourRequest = (
  session: FollowSession,
  language: PlanRouteInput['language']
): { readonly input: PlanRouteInput; readonly rejoinM: number } | null => {
  const from = session.progress.last
  const target = rejoinPoint(session, session.progress)
  if (from === null || target === null || !session.route.plan) return null
  return {
    rejoinM: target.alongM,
    input: {
      origin: { lat: from.lat, lon: from.lon },
      ...(session.progress.heading !== null && {
        heading: (session.progress.heading + 360) % 360,
      }),
      trip: {
        type: 'oneWay',
        stops: [{ lat: target.lat, lon: target.lon }],
      },
      curves: 'direct',
      avoid: session.route.plan.avoid,
      language,
    },
  }
}

export const failureOf = (
  error: unknown
): { readonly reason: RecalculationFailure; readonly waitMs: number } => {
  if (Predicate.isTagged(error, 'RoutingLimitReached'))
    return {
      reason: 'limit',
      waitMs: Predicate.hasProperty(error, 'retryAfterS')
        ? Number(error.retryAfterS) * 1000
        : 0,
    }
  if (Predicate.isTagged(error, 'RouteNotFound'))
    return { reason: 'noRoute', waitMs: 0 }
  const kind = classifyError(error)
  if (kind === 'offline') return { reason: 'offline', waitMs: 0 }
  if (kind === 'unauthorized')
    return { reason: 'account', waitMs: ACCOUNT_WAIT_MS }
  return { reason: 'unavailable', waitMs: 0 }
}
