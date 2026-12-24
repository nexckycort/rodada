import { Effect, Layer, Predicate, Schema } from 'effect'
import {
  HttpClient,
  HttpClientError,
  type HttpClientRequest,
  HttpClientResponse,
} from 'effect/http'
import { RoutingHttp } from '../src/modules/routing/routing-http.ts'

export const ROUTING_CONFIG = {
  GRAPHHOPPER_URL: 'http://graphhopper.test',
  PHOTON_URL: 'http://photon.test',
}

export const MEDELLIN = { lat: 6.2442, lon: -75.5812 }
export const JARDIN = { lat: 5.5986, lon: -75.8194 }

const Question = Schema.Struct({
  points: Schema.Array(Schema.Tuple([Schema.Finite, Schema.Finite])),
  locale: Schema.String,
  headings: Schema.optionalKey(Schema.Array(Schema.Finite)),
  algorithm: Schema.optionalKey(Schema.String),
  'round_trip.distance': Schema.optionalKey(Schema.Finite),
  'round_trip.seed': Schema.optionalKey(Schema.Finite),
  custom_model: Schema.Struct({
    distance_influence: Schema.Finite,
    priority: Schema.Array(
      Schema.Struct({ if: Schema.String, multiply_by: Schema.String })
    ),
  }),
})
export type Question = typeof Question.Type

const decodeQuestion = Schema.decodeUnknownSync(Schema.fromJsonString(Question))

type Path = {
  readonly points: readonly (readonly [lat: number, lon: number])[]
  readonly distanceM?: number
  readonly minutes?: number
  readonly surface?: string
  readonly toll?: string
  readonly roadClass?: string
  readonly turns?: readonly {
    readonly sign: number
    readonly at: number
    readonly street_name?: string
    readonly street_destination?: string
    readonly exit_number?: number
  }[]
  readonly snapped?: readonly (readonly [lat: number, lon: number])[]
}

export const graphHopperPath = (path: Path) => {
  const last = path.points.length - 1
  const coordinates = path.points.map(([lat, lon]) => [lon, lat, 1500])
  return {
    distance: path.distanceM ?? 10_000,
    time: (path.minutes ?? 20) * 60_000,
    points: { type: 'LineString', coordinates },
    snapped_waypoints: {
      type: 'LineString',
      coordinates: (path.snapped ?? []).map(([lat, lon]) => [lon, lat]),
    },
    instructions: [
      { sign: 0, interval: [0, last], text: 'Continúa' },
      ...(path.turns ?? []).map(({ at, ...turn }) => ({
        ...turn,
        interval: [at, last],
      })),
      { sign: 4, interval: [last, last], text: 'Fin' },
    ],
    details: {
      surface: [[0, last, path.surface ?? 'asphalt']],
      toll: [[0, last, path.toll ?? 'missing']],
      road_class: [[0, last, path.roadClass ?? 'secondary']],
    },
  }
}

export const refusesLoop = () =>
  Response.json(
    {
      message:
        'Could not find a valid point after 3 tries, for the point:4,-74',
      hints: [{ details: 'java.lang.IllegalArgumentException' }],
    },
    { status: 400 }
  )

export const refuses = (exception: string) =>
  Response.json(
    {
      message: 'refused',
      hints: [
        { details: `com.graphhopper.util.exceptions.${exception}Exception` },
      ],
    },
    { status: 400 }
  )

export const routingResponds = (answer: {
  readonly route?: (question: Question) => Response | null
  readonly places?: (url: URL) => Response
}) => {
  const questions: Question[] = []
  const searches: URLSearchParams[] = []
  const respond = (request: HttpClientRequest.HttpClientRequest, url: URL) => {
    if (url.pathname === '/api') {
      searches.push(url.searchParams)
      return answer.places?.(url) ?? Response.json({}, { status: 404 })
    }
    const question = decodeQuestion(
      Predicate.isTagged(request.body, 'Uint8Array')
        ? new TextDecoder().decode(request.body.body)
        : ''
    )
    questions.push(question)
    return answer.route?.(question) ?? null
  }
  const layer = Layer.succeed(
    RoutingHttp,
    HttpClient.make((request, url) => {
      const response = respond(request, url)
      return response === null
        ? Effect.never
        : Effect.succeed(HttpClientResponse.fromWeb(request, response))
    })
  )
  return { questions, searches, layer }
}

export const routingDown = () =>
  Layer.succeed(
    RoutingHttp,
    HttpClient.make((request) =>
      Effect.fail(
        new HttpClientError.HttpClientError({
          reason: new HttpClientError.TransportError({
            request,
            description: 'connection refused',
          }),
        })
      )
    )
  )
