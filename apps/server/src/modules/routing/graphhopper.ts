import { RouteNotFound } from '@rodada/contracts'
import { haversineM, type LatLon, routeLine } from '@rodada/core'
import { Effect, Layer, Option, Schema } from 'effect'
import { HttpClientRequest, HttpClientResponse } from 'effect/http'
import { env } from '../../config/env.ts'
import {
  EngineDown,
  type EngineRoute,
  type RoadPreferences,
  RoutingEngine,
} from './engine.ts'
import { customModel, UNPAVED } from './graphhopper-model.ts'
import { Instruction, toSteps } from './graphhopper-steps.ts'
import { RoutingHttp } from './routing-http.ts'

const PROFILE = 'rodada'
const FARTHEST_ROAD_M = 3000
const HEADING_PENALTY_S = 120

const Position = Schema.TupleWithRest(
  Schema.Tuple([Schema.Finite, Schema.Finite]),
  [Schema.Finite]
)

const Detail = Schema.Array(
  Schema.Tuple([Schema.Int, Schema.Int, Schema.NullOr(Schema.String)])
)

const Path = Schema.Struct({
  distance: Schema.Finite,
  time: Schema.Finite,
  points: Schema.Struct({ coordinates: Schema.Array(Position) }),
  snapped_waypoints: Schema.Struct({ coordinates: Schema.Array(Position) }),
  instructions: Schema.Array(Instruction),
  details: Schema.Struct({
    surface: Detail,
    toll: Detail,
    road_class: Detail,
  }),
})
type Path = typeof Path.Type

const Answer = Schema.Struct({ paths: Schema.Array(Path) })

const Refusal = Schema.Struct({
  message: Schema.String,
  hints: Schema.Array(
    Schema.Struct({ details: Schema.optionalKey(Schema.String) })
  ),
})

const NO_LOOP_POINT = 'Could not find a valid point'

const REASONS = [
  ['PointOutOfBoundsException', 'outsideArea'],
  ['PointNotFoundException', 'noRoadNearby'],
  ['ConnectionNotFoundException', 'notConnected'],
  ['PointDistanceExceededException', 'notConnected'],
  ['MaximumNodesExceededException', 'notConnected'],
] as const

export const GraphHopperEngine = Layer.effect(
  RoutingEngine,
  Effect.gen(function* () {
    const http = yield* RoutingHttp
    const url = yield* env.graphhopperUrl

    const ask = Effect.fn('GraphHopper.route')(
      function* (
        points: readonly LatLon[],
        preferences: RoadPreferences,
        options: object
      ) {
        if (Option.isNone(url)) {
          return yield* new EngineDown({
            operation: 'route',
            cause: 'GRAPHHOPPER_URL is not set',
          })
        }
        const response = yield* HttpClientRequest.post(
          `${url.value}/route`
        ).pipe(
          HttpClientRequest.bodyJsonUnsafe({
            profile: PROFILE,
            points: points.map((point) => [point.lon, point.lat]),
            points_encoded: false,
            elevation: true,
            locale: preferences.language,
            details: ['surface', 'toll', 'road_class'],
            custom_model: customModel(preferences),
            ...options,
          }),
          http.execute
        )
        if (response.status === 400) {
          const refusal =
            yield* HttpClientResponse.schemaBodyJson(Refusal)(response)
          const reason = reasonOf(refusal)
          if (reason !== undefined) return yield* new RouteNotFound({ reason })
        }
        if (response.status !== 200) {
          return yield* new EngineDown({
            operation: 'route',
            cause: `answered ${response.status}`,
          })
        }
        const answer =
          yield* HttpClientResponse.schemaBodyJson(Answer)(response)
        if (answer.paths.some((path) => strayed(points, path))) {
          return yield* new RouteNotFound({ reason: 'noRoadNearby' })
        }
        return answer.paths.map(toEngineRoute)
      },
      Effect.catchTags({
        HttpClientError: (error) =>
          Effect.fail(
            new EngineDown({ operation: 'route', cause: error.reason._tag })
          ),
        SchemaError: () =>
          Effect.fail(
            new EngineDown({ operation: 'route', cause: 'unexpected answer' })
          ),
      }),
      Effect.timeoutOrElse({
        duration: '12 seconds',
        orElse: () =>
          Effect.fail(new EngineDown({ operation: 'route', cause: 'timeout' })),
      })
    )

    return RoutingEngine.of({
      routes: (request) =>
        ask(request.points, request, {
          ...(request.heading !== undefined && {
            headings: [request.heading],
            heading_penalty: HEADING_PENALTY_S,
          }),
          ...(request.alternatives !== undefined && {
            algorithm: 'alternative_route',
            'alternative_route.max_paths': request.alternatives,
            'alternative_route.max_weight_factor': 1.8,
          }),
        }),
      loop: (request) =>
        ask([request.origin], request, {
          algorithm: 'round_trip',
          'round_trip.distance': Math.round(request.distanceM),
          'round_trip.seed': request.seed,
        }).pipe(
          Effect.map((routes) =>
            routes.map((route) => ({
              ...route,
              steps: route.steps.filter((step) => step.kind !== 'via'),
            }))
          )
        ),
    })
  })
)

const reasonOf = (refusal: typeof Refusal.Type) =>
  refusal.message.startsWith(NO_LOOP_POINT)
    ? 'notConnected'
    : knownReason(refusal)

const knownReason = (refusal: typeof Refusal.Type) =>
  REASONS.find(([exception]) =>
    refusal.hints.some((hint) => hint.details?.endsWith(exception))
  )?.[1]

const toLatLon = ([lon, lat]: typeof Position.Type): LatLon => ({ lat, lon })

const strayed = (points: readonly LatLon[], path: Path) =>
  points.some((point, index) => {
    const snapped = path.snapped_waypoints.coordinates[index]
    return (
      snapped !== undefined &&
      haversineM(point, toLatLon(snapped)) > FARTHEST_ROAD_M
    )
  })

const toEngineRoute = (path: Path): EngineRoute => {
  const points = path.points.coordinates.map((position) => ({
    ...toLatLon(position),
    alt: position[2] ?? null,
  }))
  const alongM = routeLine(points, false).alongM
  const lengthOf = (
    detail: typeof Detail.Type,
    matches: (value: string | null) => boolean
  ) =>
    detail
      .filter(([, , value]) => matches(value))
      .reduce(
        (sum, [from, to]) => sum + (alongM[to] ?? 0) - (alongM[from] ?? 0),
        0
      )
  return {
    points,
    distanceM: path.distance,
    durationS: path.time / 1000,
    turnsM: path.instructions.map(
      (instruction) => alongM[instruction.interval[0]] ?? 0
    ),
    steps: toSteps(path.instructions),
    unpavedM: lengthOf(
      path.details.surface,
      (value) => value !== null && UNPAVED.includes(value)
    ),
    unknownSurfaceM: lengthOf(
      path.details.surface,
      (value) => value === null || value === 'missing' || value === 'other'
    ),
    tollM: lengthOf(path.details.toll, (value) => value === 'all'),
    highwayM: lengthOf(
      path.details.road_class,
      (value) => value === 'motorway' || value === 'trunk'
    ),
  }
}
