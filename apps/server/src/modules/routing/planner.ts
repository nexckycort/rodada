import { type PlanRouteInput, RouteNotFound } from '@rodada/contracts'
import {
  chooseLoop,
  chooseRoute,
  type LatLon,
  type RouteCandidate,
  repeatedShare,
  routeCurves,
} from '@rodada/core'
import { type Context, Effect } from 'effect'
import type { EngineRoute, RoutingEngine } from './engine.ts'

export type PlanCandidate = EngineRoute & RouteCandidate

type Engine = Context.Service.Shape<typeof RoutingEngine>

const LEVELS = {
  direct: ['direct'],
  curvy: ['direct', 'curvy'],
  veryCurvy: ['direct', 'curvy', 'veryCurvy'],
} as const

const WAYS_BACK = 3
const LOOP_SEEDS = [1, 2, 3]
const LOOP_FIRST_GUESS = 0.6
const ENGINE_CALLS = { concurrency: 3 }

export const planWith = (engine: Engine, input: PlanRouteInput) => {
  if (input.trip.type === 'loop') {
    return loop(engine, input, input.trip.distanceM, input.trip.variant)
  }
  if (input.trip.type === 'roundTrip') {
    return roundTrip(engine, input, input.trip.stops)
  }
  return oneWay(engine, input, input.trip.stops)
}

const oneWay = Effect.fn('Routing.oneWay')(function* (
  engine: Engine,
  input: PlanRouteInput,
  stops: readonly LatLon[]
) {
  const routes = yield* Effect.forEach(
    LEVELS[input.curves],
    (curves) =>
      engine.routes({
        ...input,
        curves,
        points: [input.origin, ...stops],
      }),
    ENGINE_CALLS
  )
  return yield* found(
    chooseRoute(
      routes.flat().map((route) => measured(route, input)),
      input.curves
    )
  )
})

const roundTrip = Effect.fn('Routing.roundTrip')(function* (
  engine: Engine,
  input: PlanRouteInput,
  stops: readonly LatLon[]
) {
  const out = yield* oneWay(engine, input, stops)
  const turningPoint = stops.at(-1) ?? input.origin
  const back = yield* Effect.forEach(
    LEVELS[input.curves],
    (curves) =>
      engine.routes({
        ...input,
        curves,
        heading: undefined,
        points: [turningPoint, input.origin],
        alternatives: WAYS_BACK,
      }),
    ENGINE_CALLS
  )
  return yield* found(
    chooseRoute(
      back.flat().map((route) => measured(joined(out, route), input)),
      input.curves === 'direct' ? 'curvy' : input.curves
    )
  )
})

const loop = Effect.fn('Routing.loop')(function* (
  engine: Engine,
  input: PlanRouteInput,
  distanceM: number,
  variant: number
) {
  const ask = (seed: number, askedM: number) =>
    engine.loop({ ...input, distanceM: askedM, seed }).pipe(
      Effect.map((routes) =>
        routes.map((route) => ({ seed, askedM, ...measured(route, input) }))
      ),
      Effect.catchTag('RouteNotFound', () => Effect.succeed([]))
    )
  const first = yield* Effect.forEach(
    LOOP_SEEDS,
    (seed) =>
      ask(variant * LOOP_SEEDS.length + seed, distanceM * LOOP_FIRST_GUESS),
    ENGINE_CALLS
  )
  const second = yield* Effect.forEach(
    first.flat(),
    (route) => ask(route.seed, (route.askedM * distanceM) / route.distanceM),
    ENGINE_CALLS
  )
  return yield* found(
    chooseLoop([...first.flat(), ...second.flat()], distanceM, input.curves)
  )
})

const found = <Candidate>(candidate: Candidate | null) =>
  candidate === null
    ? Effect.fail(new RouteNotFound({ reason: 'notConnected' }))
    : Effect.succeed(candidate)

const measured = (
  route: EngineRoute,
  { avoid }: PlanRouteInput
): PlanCandidate => ({
  ...route,
  curves: routeCurves(route.points, route.turnsM),
  repeated: repeatedShare(route.points),
  unwanted:
    ((avoid.unpaved ? route.unpavedM : 0) +
      (avoid.tolls ? route.tollM : 0) +
      (avoid.highways ? route.highwayM : 0)) /
    Math.max(route.distanceM, 1),
})

const joined = (out: EngineRoute, back: EngineRoute): EngineRoute => ({
  points: [...out.points, ...back.points.slice(1)],
  distanceM: out.distanceM + back.distanceM,
  durationS: out.durationS + back.durationS,
  turnsM: [...out.turnsM, ...back.turnsM.map((turnM) => out.distanceM + turnM)],
  steps: [
    ...out.steps.map((step) =>
      step.kind === 'arrive' ? { ...step, kind: 'via' as const } : step
    ),
    ...back.steps.map((step) => ({
      ...step,
      point: out.points.length - 1 + step.point,
    })),
  ],
  unpavedM: out.unpavedM + back.unpavedM,
  unknownSurfaceM: out.unknownSurfaceM + back.unknownSurfaceM,
  tollM: out.tollM + back.tollM,
  highwayM: out.highwayM + back.highwayM,
})
