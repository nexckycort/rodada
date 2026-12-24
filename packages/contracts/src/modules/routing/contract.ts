import { Schema } from 'effect'
import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { literalsWithFallback } from '../../schema.ts'
import { Authentication } from '../auth/contract.ts'

const between = (minimum: number, maximum: number) =>
  Schema.isBetween({ minimum, maximum })

export const Coordinate = Schema.Struct({
  lat: Schema.Finite.check(between(-90, 90)),
  lon: Schema.Finite.check(between(-180, 180)),
})
export type Coordinate = typeof Coordinate.Type

const Stops = Schema.Array(Coordinate).check(
  Schema.isMinLength(1),
  Schema.isMaxLength(10)
)

export const LOOP_MIN_M = 20_000
export const LOOP_MAX_M = 500_000

export const RouteTrip = Schema.Union([
  Schema.Struct({ type: Schema.Literal('oneWay'), stops: Stops }),
  Schema.Struct({ type: Schema.Literal('roundTrip'), stops: Stops }),
  Schema.Struct({
    type: Schema.Literal('loop'),
    distanceM: Schema.Finite.check(between(LOOP_MIN_M, LOOP_MAX_M)),
    variant: Schema.Int.check(between(0, 1000)),
  }),
])
export type RouteTrip = typeof RouteTrip.Type

export const CurveLevel = Schema.Literals(['direct', 'curvy', 'veryCurvy'])
export type CurveLevel = typeof CurveLevel.Type

export const PlanRouteInput = Schema.Struct({
  origin: Coordinate,
  heading: Schema.optionalKey(Schema.Finite.check(between(0, 360))),
  trip: RouteTrip,
  curves: CurveLevel,
  avoid: Schema.Struct({
    unpaved: Schema.Boolean,
    tolls: Schema.Boolean,
    highways: Schema.Boolean,
  }),
  language: Schema.Literals(['es', 'en']),
})
export type PlanRouteInput = typeof PlanRouteInput.Type

export const RouteStep = Schema.Struct({
  kind: literalsWithFallback(
    [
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
    ],
    'unknown'
  ),
  point: Schema.Int,
  street: Schema.NullOr(Schema.String),
  toward: Schema.NullOr(Schema.String),
  exit: Schema.NullOr(Schema.Int),
})
export type RouteStep = typeof RouteStep.Type

export const PlannedRoute = Schema.Struct({
  points: Schema.Array(
    Schema.Tuple([Schema.Finite, Schema.Finite, Schema.NullOr(Schema.Finite)])
  ),
  distanceM: Schema.Finite,
  durationS: Schema.Finite,
  curves: Schema.Struct({ score: Schema.Finite, bends: Schema.Int }),
  surface: Schema.Struct({
    unpavedM: Schema.Finite,
    unknownM: Schema.Finite,
  }),
  tollM: Schema.Finite,
  highwayM: Schema.Finite,
  steps: Schema.Array(RouteStep),
})
export type PlannedRoute = typeof PlannedRoute.Type

export const PlaceQuery = Schema.Struct({
  q: Schema.String.check(Schema.isMinLength(2), Schema.isMaxLength(80)),
  lat: Schema.optionalKey(Schema.FiniteFromString.check(between(-90, 90))),
  lon: Schema.optionalKey(Schema.FiniteFromString.check(between(-180, 180))),
  language: Schema.Literals(['es', 'en']),
})
export type PlaceQuery = typeof PlaceQuery.Type

export const Place = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  area: Schema.NullOr(Schema.String),
  lat: Schema.Finite,
  lon: Schema.Finite,
})
export type Place = typeof Place.Type

export const PlaceList = Schema.Struct({ data: Schema.Array(Place) })

export class RoutingUnavailable extends Schema.TaggedError<RoutingUnavailable>()(
  'RoutingUnavailable',
  {},
  { httpApiStatus: 503 }
) {}

export class RouteNotFound extends Schema.TaggedError<RouteNotFound>()(
  'RouteNotFound',
  {
    reason: literalsWithFallback(
      ['noRoadNearby', 'outsideArea', 'notConnected'],
      'unknown'
    ),
  },
  { httpApiStatus: 422 }
) {}

export class RoutingLimitReached extends Schema.TaggedError<RoutingLimitReached>()(
  'RoutingLimitReached',
  { retryAfterS: Schema.Int },
  { httpApiStatus: 429 }
) {}

export const RoutingApi = HttpApiGroup.make('routing')
  .add(
    HttpApiEndpoint.post('plan', '/api/routes/plan', {
      payload: PlanRouteInput,
      success: PlannedRoute,
      error: [RouteNotFound, RoutingLimitReached, RoutingUnavailable],
    })
  )
  .add(
    HttpApiEndpoint.get('places', '/api/places', {
      query: PlaceQuery,
      success: PlaceList,
      error: [RoutingLimitReached, RoutingUnavailable],
    })
  )
  .middleware(Authentication)
