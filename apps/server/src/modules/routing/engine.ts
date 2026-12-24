import type { PlanRouteInput, RouteNotFound } from '@rodada/contracts'
import type { LatLon, RoutePoint } from '@rodada/core'
import { Context, Data, type Effect } from 'effect'

export type RoadPreferences = Pick<
  PlanRouteInput,
  'curves' | 'avoid' | 'language'
>

export type RouteRequest = RoadPreferences & {
  readonly points: readonly LatLon[]
  readonly heading?: number | undefined
  readonly alternatives?: number
}

export type LoopRequest = RoadPreferences & {
  readonly origin: LatLon
  readonly distanceM: number
  readonly seed: number
}

export type EngineRoute = {
  readonly points: readonly RoutePoint[]
  readonly distanceM: number
  readonly durationS: number
  readonly turnsM: readonly number[]
  readonly unpavedM: number
  readonly unknownSurfaceM: number
  readonly tollM: number
  readonly highwayM: number
}

export class EngineDown extends Data.TaggedError('EngineDown')<{
  readonly operation: string
  readonly cause: unknown
}> {}

export class RoutingEngine extends Context.Service<
  RoutingEngine,
  {
    readonly routes: (
      request: RouteRequest
    ) => Effect.Effect<readonly EngineRoute[], EngineDown | RouteNotFound>
    readonly loop: (
      request: LoopRequest
    ) => Effect.Effect<readonly EngineRoute[], EngineDown | RouteNotFound>
  }
>()('@rodada/server/modules/routing/RoutingEngine') {}
