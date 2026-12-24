import type { Strings } from '@rodada/i18n'
import { Predicate } from 'effect'
import type { RoutePlan } from '../routes/route-row'
import { classifyError } from '../sync/errors'
import type { PlanDraft } from './plan-draft'

const WORTH_SAYING_M = 500

export const planErrorText = (
  error: unknown,
  trip: PlanDraft['trip'],
  texts: Strings['plan']['errors']
) => {
  if (Predicate.isTagged(error, 'RoutingUnavailable')) return texts.unavailable
  if (Predicate.isTagged(error, 'RoutingLimitReached'))
    return texts.limit(
      Predicate.hasProperty(error, 'retryAfterS')
        ? Math.max(1, Math.ceil(Number(error.retryAfterS) / 60))
        : 60
    )
  if (Predicate.isTagged(error, 'RouteNotFound')) {
    const reason = Predicate.hasProperty(error, 'reason') ? error.reason : null
    if (reason === 'noRoadNearby') return texts.noRoadNearby
    if (reason === 'outsideArea') return texts.outsideArea
    return trip === 'loop' ? texts.noLoop : texts.notConnected
  }
  const kind = classifyError(error)
  if (kind === 'offline') return texts.offline
  if (kind === 'unauthorized') return texts.unauthorized
  return texts.failed
}

export const planNotes = (
  plan: Pick<RoutePlan, 'unpavedM' | 'unknownM' | 'tollM' | 'highwayM'>,
  texts: Strings['plan']['notes'],
  distance: (meters: number) => string
): readonly string[] =>
  [
    plan.unpavedM > WORTH_SAYING_M
      ? texts.unpaved(distance(plan.unpavedM))
      : null,
    plan.unknownM > WORTH_SAYING_M
      ? texts.unknown(distance(plan.unknownM))
      : null,
    plan.tollM > 0 ? texts.tolls : null,
    plan.highwayM > WORTH_SAYING_M
      ? texts.highways(distance(plan.highwayM))
      : null,
  ].filter((note) => note !== null)

export const planName = (
  draft: Pick<PlanDraft, 'trip' | 'loopM' | 'stops'>,
  texts: Strings['plan']['names'],
  distance: (meters: number) => string
) => {
  if (draft.trip === 'loop') return texts.loop(distance(draft.loopM))
  const destination = draft.stops.at(-1)?.name
  return destination ? texts.to(destination) : texts.planned
}
