import { describe, expect, test } from 'bun:test'
import { ApiDefect } from '@rodada/api-client'
import { followSession } from '../routes/follow-session'
import type { SavedRoute } from '../routes/route-row'
import {
  afterAttempt,
  detourRequest,
  failureOf,
  isDue,
  NO_ATTEMPTS,
  settled,
} from './recalculation'

const NOW = 1_800_000_000_000

const route: SavedRoute = {
  id: 'route-1',
  name: 'Al norte',
  source: 'plan',
  createdAt: NOW,
  distanceM: 11_119,
  gainM: null,
  lossM: null,
  elevation: [],
  loose: false,
  points: [
    { lat: 5, lon: -75, alt: null },
    { lat: 5.1, lon: -75, alt: null },
  ],
  plan: {
    durationS: 900,
    bends: 3,
    unpavedM: 0,
    unknownM: 0,
    tollM: 0,
    highwayM: 0,
    curves: 'veryCurvy',
    avoid: { unpaved: true, tolls: false, highways: false },
  },
}

const lost = () => {
  const session = followSession(route, NOW)
  return {
    ...session,
    progress: {
      ...session.progress,
      phase: 'offRoute' as const,
      alongM: 2000,
      heading: 90,
      last: { t: NOW, lat: 5.02, lon: -74.99 },
      back: {
        lat: 5.02,
        lon: -75,
        alongM: 2224,
        distanceM: 1100,
        bearing: 270,
      },
    },
  }
}

describe('when to ask for another route', () => {
  test('asks at once, then waits longer each time', () => {
    expect(isDue(NO_ATTEMPTS, 'offRoute', NOW)).toBe(true)
    expect(isDue(NO_ATTEMPTS, 'onRoute', NOW)).toBe(false)
    expect(isDue(NO_ATTEMPTS, 'approaching', NOW)).toBe(false)
    const waits = Array.from({ length: 6 }).reduce<{
      attempts: typeof NO_ATTEMPTS
      seconds: number[]
    }>(
      (run) => {
        const attempts = afterAttempt(run.attempts, NOW)
        return {
          attempts,
          seconds: [...run.seconds, (attempts.nextAt - NOW) / 1000],
        }
      },
      { attempts: NO_ATTEMPTS, seconds: [] }
    )
    expect(waits.seconds).toEqual([10, 20, 40, 80, 120, 120])
  })

  test('starts over only after riding the route for a while', () => {
    const tried = afterAttempt(NO_ATTEMPTS, NOW)
    const back = settled(tried, 'onRoute', NOW + 1000)
    expect(settled(back, 'onRoute', NOW + 30_000).tries).toBe(1)
    expect(settled(back, 'onRoute', NOW + 61_000)).toEqual(NO_ATTEMPTS)
    const again = settled(back, 'offRoute', NOW + 30_000)
    expect(settled(again, 'onRoute', NOW + 61_000).tries).toBe(1)
  })

  test('respects the wait the server asks for', () => {
    const limit = failureOf({ _tag: 'RoutingLimitReached', retryAfterS: 900 })
    expect(limit).toEqual({ reason: 'limit', waitMs: 900_000 })
    expect(afterAttempt(NO_ATTEMPTS, NOW, limit.waitMs).nextAt).toBe(
      NOW + 900_000
    )
  })
})

describe('what to ask', () => {
  test('goes from here to a point ahead on the route, by the shortest way', () => {
    const request = detourRequest(lost(), 'es')
    expect(request?.rejoinM).toBeCloseTo(2224 + 1650, 0)
    expect(request?.input).toMatchObject({
      origin: { lat: 5.02, lon: -74.99 },
      heading: 90,
      trip: { type: 'oneWay' },
      curves: 'direct',
      avoid: { unpaved: true },
    })
  })

  test('has nothing to ask for a route that was not planned', () => {
    const session = lost()
    const { plan: _, ...imported } = session.route
    expect(detourRequest({ ...session, route: imported }, 'es')).toBeNull()
  })
})

describe('failureOf', () => {
  test('tells apart what the rider should know', () => {
    expect(
      [
        new ApiDefect({ cause: new Error('network') }),
        { _tag: 'Unauthorized' },
        { _tag: 'RouteNotFound', reason: 'notConnected' },
        { _tag: 'RoutingUnavailable' },
        new Error('routing-timeout'),
      ].map((error) => failureOf(error).reason)
    ).toEqual(['offline', 'account', 'noRoute', 'unavailable', 'unavailable'])
  })
})
