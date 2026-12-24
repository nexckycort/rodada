import {
  type LatLon,
  MANEUVER_KINDS,
  type RouteShape,
  type RouteStep,
  simplify,
} from '@rodada/core'
import { Option, Schema } from 'effect'
import { previewFromJson } from '../storage/rows'

const PREVIEW_TOLERANCE_M = 40

export const ROUTE_SOURCES = ['gpx', 'ride', 'plan'] as const

export type RouteSource = (typeof ROUTE_SOURCES)[number]

export const RoutePlan = Schema.Struct({
  durationS: Schema.Finite,
  bends: Schema.Finite,
  unpavedM: Schema.Finite,
  unknownM: Schema.Finite,
  tollM: Schema.Finite,
  highwayM: Schema.Finite,
  curves: Schema.Literals(['direct', 'curvy', 'veryCurvy']),
  avoid: Schema.Struct({
    unpaved: Schema.Boolean,
    tolls: Schema.Boolean,
    highways: Schema.Boolean,
  }),
})
export type RoutePlan = typeof RoutePlan.Type

const SavedStep = Schema.Struct({
  kind: Schema.String,
  alongM: Schema.Finite,
  street: Schema.NullOr(Schema.String),
  toward: Schema.NullOr(Schema.String),
  exit: Schema.NullOr(Schema.Finite),
})

export const RouteData = Schema.Struct({
  points: Schema.Array(
    Schema.Tuple([Schema.Finite, Schema.Finite, Schema.NullOr(Schema.Finite)])
  ),
  elevation: Schema.Array(Schema.Tuple([Schema.Finite, Schema.Finite])),
  loose: Schema.Boolean,
  plan: Schema.optionalKey(RoutePlan),
  steps: Schema.optionalKey(Schema.Array(SavedStep)),
})
export type RouteData = typeof RouteData.Type

export type PlannedShape = RouteShape & {
  readonly plan?: RoutePlan
  readonly steps?: readonly RouteStep[]
}

export type NewRoute = PlannedShape & {
  readonly name: string
  readonly source: RouteSource
}

export type SavedRoute = NewRoute & {
  readonly id: string
  readonly createdAt: number
}

export type RouteSummary = {
  readonly id: string
  readonly name: string
  readonly distanceM: number
  readonly gainM: number | null
  readonly previewTrack: readonly LatLon[]
}

export type RouteSummaryRow = {
  id: string
  name: string
  distance_m: number
  gain_m: number | null
  preview_json: string
}

export type RouteRow = RouteSummaryRow & {
  source: string
  loss_m: number | null
  data_json: string
  created_at: number
}

const decodeData = Schema.decodeUnknownOption(Schema.fromJsonString(RouteData))

export const routeData = (route: PlannedShape): RouteData => ({
  points: route.points.map((point) => [
    round(point.lat, 1e6),
    round(point.lon, 1e6),
    point.alt === null ? null : round(point.alt, 10),
  ]),
  elevation: route.elevation.map((point) => [
    round(point.distanceM, 1),
    round(point.altM, 10),
  ]),
  loose: route.loose,
  ...(route.plan && { plan: route.plan }),
  ...(route.steps && {
    steps: route.steps.map((step) => ({
      ...step,
      alongM: round(step.alongM, 10),
    })),
  }),
})

export const shapeFromData = (
  data: RouteData
): Pick<PlannedShape, 'points' | 'elevation' | 'loose' | 'plan' | 'steps'> => ({
  points: data.points.map(([lat, lon, alt]) => ({ lat, lon, alt })),
  elevation: data.elevation.map(([distanceM, altM]) => ({ distanceM, altM })),
  loose: data.loose,
  ...(data.plan && { plan: data.plan }),
  ...(data.steps && {
    steps: data.steps.map((step) => ({
      ...step,
      kind: MANEUVER_KINDS.find((kind) => kind === step.kind) ?? 'unknown',
    })),
  }),
})

export const previewJson = (route: RouteShape) =>
  JSON.stringify(simplify(route.points, PREVIEW_TOLERANCE_M))

export const summaryFromRow = (row: RouteSummaryRow): RouteSummary => ({
  id: row.id,
  name: row.name,
  distanceM: row.distance_m,
  gainM: row.gain_m,
  previewTrack: previewFromJson(row.preview_json),
})

export const routeFromRow = (row: RouteRow): SavedRoute | null =>
  Option.match(decodeData(row.data_json), {
    onNone: () => null,
    onSome: (data) => ({
      id: row.id,
      name: row.name,
      source: ROUTE_SOURCES.find((source) => source === row.source) ?? 'gpx',
      distanceM: row.distance_m,
      gainM: row.gain_m,
      lossM: row.loss_m,
      createdAt: row.created_at,
      ...shapeFromData(data),
    }),
  })

const round = (value: number, scale: number) =>
  Math.round(value * scale) / scale
