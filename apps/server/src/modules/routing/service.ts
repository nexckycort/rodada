import {
  type PlaceQuery,
  type PlannedRoute,
  type PlanRouteInput,
  RoutingLimitReached,
  RoutingUnavailable,
} from '@rodada/contracts'
import { routeLine, thinBetween } from '@rodada/core'
import { Context, Effect, Layer } from 'effect'
import { env } from '../../config/env.ts'
import { type EngineDown, RoutingEngine } from './engine.ts'
import { PlaceSearch } from './photon.ts'
import { type PlanCandidate, planWith } from './planner.ts'
import { RoutingRepo, type RoutingUse } from './repo.ts'

export class Routing extends Context.Service<Routing>()(
  '@rodada/server/modules/routing/Routing',
  {
    make: Effect.gen(function* () {
      const repo = yield* RoutingRepo
      const engine = yield* RoutingEngine
      const search = yield* PlaceSearch
      const allowed = {
        plan: yield* env.routingPlansPerHour,
        search: yield* env.routingSearchesPerHour,
      }

      const spend = Effect.fn('Routing.spend')(function* (
        userId: string,
        kind: RoutingUse
      ) {
        const usage = yield* repo.use(userId, kind)
        if (usage.used > allowed[kind]) {
          return yield* new RoutingLimitReached({
            retryAfterS: usage.resetsInS,
          })
        }
        return undefined
      })

      return {
        plan: Effect.fn('Routing.plan')(function* (
          userId: string,
          input: PlanRouteInput
        ) {
          yield* spend(userId, 'plan')
          return toPlannedRoute(
            yield* planWith(engine, input).pipe(
              Effect.catchTag('EngineDown', unavailable)
            )
          )
        }),

        places: Effect.fn('Routing.places')(function* (
          userId: string,
          query: PlaceQuery
        ) {
          yield* spend(userId, 'search')
          return {
            data: yield* search
              .search(query)
              .pipe(Effect.catchTag('EngineDown', unavailable)),
          }
        }),
      }
    }),
  }
) {
  static readonly layer = Layer.effect(Routing, Routing.make)
}

const unavailable = (error: EngineDown) =>
  Effect.logWarning('Routing engine failed', error).pipe(
    Effect.andThen(Effect.fail(new RoutingUnavailable()))
  )

const toPlannedRoute = (route: PlanCandidate): PlannedRoute => {
  const line = thinBetween(
    route.points,
    route.steps.map((step) => step.point)
  )
  return {
    points: line.points.map(
      (point) =>
        [
          Number(point.lat.toFixed(6)),
          Number(point.lon.toFixed(6)),
          point.alt === null ? null : Math.round(point.alt),
        ] as const
    ),
    distanceM: Math.round(routeLine(line.points, false).lengthM),
    durationS: Math.round(route.durationS),
    curves: route.curves,
    surface: {
      unpavedM: Math.round(route.unpavedM),
      unknownM: Math.round(route.unknownSurfaceM),
    },
    tollM: Math.round(route.tollM),
    highwayM: Math.round(route.highwayM),
    steps: route.steps.map((step, index) => ({
      ...step,
      point: line.marks[index] ?? 0,
    })),
  }
}
