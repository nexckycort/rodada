import { remainingM, type WayBack } from '@rodada/core'
import type { Strings } from '@rodada/i18n'
import { formatDuration } from '../i18n/format'
import type { FollowSession } from './follow-session'

const MIN_KMH = 10

const MIN_TIMED_M = 1000

const AT_ROUTE_M = 30

export const followText = (
  session: Pick<FollowSession, 'line' | 'progress'>,
  avgKmh: number,
  distance: (meters: number) => string,
  strings: Strings['routes']
) => {
  const text = strings.status
  const { phase, back, wrongWay } = session.progress
  if (phase === 'arrived') return text.arrived
  if (phase === 'approaching' && back !== null && back.distanceM < AT_ROUTE_M)
    return text.atStart
  if (phase !== 'onRoute')
    return back === null
      ? text.ready
      : text[phase](
          distance(back.distanceM),
          directionName(back, strings.directions)
        )
  if (wrongWay) return text.wrongWay
  const left = remainingM(session.line, session.progress)
  return avgKmh < MIN_KMH || left < MIN_TIMED_M
    ? text.onRoute(distance(left))
    : text.onRouteWithTime(
        distance(left),
        formatDuration((left / avgKmh) * 3.6)
      )
}

const directionName = (back: WayBack, names: readonly string[]) =>
  names[Math.round(back.bearing / 45) % names.length] ?? ''
