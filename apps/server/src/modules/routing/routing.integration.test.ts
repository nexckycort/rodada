import { describe, expect } from 'bun:test'
import { PlannedRoute } from '@rodada/contracts'
import { Effect, Schema } from 'effect'
import { makeTestApp } from '../../../testkit/app.ts'
import { testDatabase } from '../../../testkit/database.ts'
import { testEffect } from '../../../testkit/effect.ts'
import { signUp } from '../../../testkit/fixtures.ts'
import {
  graphHopperPath,
  JARDIN,
  MEDELLIN,
  type Question,
  refuses,
  refusesLoop,
  ROUTING_CONFIG,
  routingResponds,
} from '../../../testkit/routing.ts'

const databaseUrl = testDatabase()
const decodeRoute = Schema.decodeUnknownSync(PlannedRoute)

const input = (changes: object = {}) => ({
  origin: MEDELLIN,
  trip: { type: 'oneWay', stops: [JARDIN] },
  curves: 'direct',
  avoid: { unpaved: false, tolls: false, highways: false },
  language: 'es',
  ...changes,
})

const straight = (from: number, to: number, lon = -75.6) =>
  Array.from(
    { length: 21 },
    (_, index) => [from + ((to - from) * index) / 20, lon] as const
  )

const winding = Array.from(
  { length: 400 },
  (_, index) =>
    [6.24 - index * 0.0002, -75.6 + 0.0006 * Math.sin(index / 3)] as const
)

const paths = (...answers: Parameters<typeof graphHopperPath>[0][]) =>
  Response.json({ paths: answers.map(graphHopperPath) })

const likesCurves = (question: Question) =>
  question.custom_model.priority.some((rule) => rule.if.includes('curvature'))

const feature = (
  osmId: number,
  properties: object,
  coordinates = [-75.8194, 5.5986]
) => ({
  type: 'Feature',
  properties: {
    osm_type: 'N',
    osm_id: osmId,
    osm_key: 'place',
    state: 'Antioquia',
    ...properties,
  },
  geometry: { type: 'Point', coordinates },
})

describe('plan a route', () => {
  testEffect('answers 401 without an account', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      expect((yield* app.post('/api/routes/plan', input())).status).toBe(401)
    })
  )

  testEffect('answers the engine route with what the rider should know', () =>
    Effect.gen(function* () {
      const engine = routingResponds({
        route: () =>
          paths({
            points: straight(6.24, 6.14),
            distanceM: 11_600,
            minutes: 15,
            surface: 'gravel',
            toll: 'all',
            roadClass: 'trunk',
          }),
      })
      const app = yield* makeTestApp({
        databaseUrl,
        routingHttp: engine.layer,
        config: ROUTING_CONFIG,
      })
      const rider = yield* signUp(app)

      const response = yield* app.post(
        '/api/routes/plan',
        input({ heading: 90 }),
        rider.token
      )

      expect(response.status).toBe(200)
      const route = decodeRoute(response.body)
      expect(route.points[0]).toEqual([6.24, -75.6, 1500])
      expect(route.points.at(-1)).toEqual([6.14, -75.6, 1500])
      expect(route).toMatchObject({
        durationS: 900,
        curves: { score: 0, bends: 0 },
      })
      expect(route.distanceM).toBeCloseTo(11_120, -2)
      expect(route.surface.unpavedM).toBeCloseTo(11_120, -2)
      expect(route.tollM).toBeCloseTo(11_120, -2)
      expect(route.highwayM).toBeCloseTo(11_120, -2)
      expect(engine.questions).toHaveLength(1)
      expect(engine.questions[0]).toMatchObject({
        points: [
          [MEDELLIN.lon, MEDELLIN.lat],
          [JARDIN.lon, JARDIN.lat],
        ],
        locale: 'es',
        headings: [90],
      })
    })
  )

  testEffect('says each turn on the point of the route where it happens', () =>
    Effect.gen(function* () {
      const engine = routingResponds({
        route: () =>
          paths({
            points: straight(6.24, 6.14),
            turns: [
              { sign: 0, at: 0 },
              {
                sign: -2,
                at: 5,
                street_name: 'Calle 30',
                street_destination: 'Las Palmas',
              },
              { sign: 6, at: 12, street_name: '', exit_number: 2 },
              { sign: 5, at: 15 },
              { sign: 0, at: 15 },
              { sign: 77, at: 16 },
            ],
          }),
      })
      const app = yield* makeTestApp({
        databaseUrl,
        routingHttp: engine.layer,
        config: ROUTING_CONFIG,
      })
      const rider = yield* signUp(app)

      const response = yield* app.post('/api/routes/plan', input(), rider.token)

      const route = decodeRoute(response.body)
      const none = { street: null, toward: null, exit: null }
      expect(route.steps).toEqual([
        {
          ...none,
          kind: 'left',
          point: 1,
          street: 'Calle 30',
          toward: 'Las Palmas',
        },
        { ...none, kind: 'roundabout', point: 2, exit: 2 },
        { ...none, kind: 'via', point: 3 },
        { ...none, kind: 'arrive', point: 4 },
      ])
      expect(route.steps.map((step) => route.points[step.point]?.[0])).toEqual([
        6.215, 6.18, 6.165, 6.14,
      ])
    })
  )

  testEffect('sends what to avoid to the engine', () =>
    Effect.gen(function* () {
      const engine = routingResponds({
        route: () => paths({ points: straight(6.24, 6.14) }),
      })
      const app = yield* makeTestApp({
        databaseUrl,
        routingHttp: engine.layer,
        config: ROUTING_CONFIG,
      })
      const rider = yield* signUp(app)

      yield* app.post('/api/routes/plan', input(), rider.token)
      yield* app.post(
        '/api/routes/plan',
        input({ avoid: { unpaved: true, tolls: true, highways: true } }),
        rider.token
      )

      const [free, avoiding] = engine.questions.map((question) =>
        question.custom_model.priority.map((rule) => rule.if).join(' ')
      )
      expect(free).toBe('')
      expect(avoiding).toContain('toll == ALL')
      expect(avoiding).toContain('surface == GRAVEL')
      expect(avoiding).toContain('road_class == MOTORWAY')
    })
  )

  testEffect('takes the curvy road only when the rider wants curves', () =>
    Effect.gen(function* () {
      const engine = routingResponds({
        route: (question) =>
          likesCurves(question)
            ? paths({ points: winding, distanceM: 15_000, minutes: 25 })
            : paths({ points: straight(6.24, 6.16), minutes: 18 }),
      })
      const app = yield* makeTestApp({
        databaseUrl,
        routingHttp: engine.layer,
        config: ROUTING_CONFIG,
      })
      const rider = yield* signUp(app)
      const plan = (curves: string) =>
        app
          .post('/api/routes/plan', input({ curves }), rider.token)
          .pipe(Effect.map((response) => decodeRoute(response.body)))

      const direct = yield* plan('direct')
      const curvy = yield* plan('curvy')

      expect(direct.curves.score).toBe(0)
      expect(direct.durationS).toBe(18 * 60)
      expect(curvy.curves.score).toBeGreaterThan(40)
      expect(curvy.curves.bends).toBeGreaterThan(10)
      expect(curvy.durationS).toBe(25 * 60)
    })
  )

  testEffect('comes back by another road when there is one', () =>
    Effect.gen(function* () {
      const engine = routingResponds({
        route: (question) =>
          question.algorithm === 'alternative_route'
            ? paths(
                { points: straight(6.14, 6.24), minutes: 20 },
                { points: straight(6.14, 6.24, -75.55), minutes: 26 }
              )
            : paths({ points: straight(6.24, 6.14), minutes: 20 }),
      })
      const app = yield* makeTestApp({
        databaseUrl,
        routingHttp: engine.layer,
        config: ROUTING_CONFIG,
      })
      const rider = yield* signUp(app)

      const response = yield* app.post(
        '/api/routes/plan',
        input({ trip: { type: 'roundTrip', stops: [JARDIN] } }),
        rider.token
      )

      const route = decodeRoute(response.body)
      expect(route.durationS).toBe(46 * 60)
      expect(route.distanceM).toBeGreaterThan(22_000)
      expect(route.points.at(-1)).toEqual([6.24, -75.55, 1500])
      expect(route.steps.map((step) => step.kind)).toEqual(['via', 'arrive'])
      expect(route.steps.at(-1)?.point).toBe(route.points.length - 1)
    })
  )

  testEffect('adjusts a loop to the distance the rider asked for', () =>
    Effect.gen(function* () {
      const engine = routingResponds({
        route: (question) =>
          question['round_trip.seed'] === 1
            ? refusesLoop()
            : paths({
                points: straight(6.24, 6.14),
                distanceM: (question['round_trip.distance'] ?? 0) * 3,
              }),
      })
      const app = yield* makeTestApp({
        databaseUrl,
        routingHttp: engine.layer,
        config: ROUTING_CONFIG,
      })
      const rider = yield* signUp(app)

      const response = yield* app.post(
        '/api/routes/plan',
        input({ trip: { type: 'loop', distanceM: 90_000, variant: 0 } }),
        rider.token
      )

      expect(response.status).toBe(200)
      expect(engine.questions.at(-1)?.['round_trip.distance']).toBeCloseTo(
        30_000,
        -3
      )
      expect(engine.questions[0]?.points).toEqual([
        [MEDELLIN.lon, MEDELLIN.lat],
      ])
    })
  )
})

describe('when a route cannot be planned', () => {
  const planWith = Effect.fn(function* (
    route: () => Response | null,
    changes: object = {}
  ) {
    const app = yield* makeTestApp({
      databaseUrl,
      routingHttp: routingResponds({ route }).layer,
      config: ROUTING_CONFIG,
    })
    const rider = yield* signUp(app)
    return yield* app.post('/api/routes/plan', input(changes), rider.token)
  })

  testEffect('says why the engine found no route', () =>
    Effect.gen(function* () {
      const reasons = yield* Effect.forEach(
        [
          'PointOutOfBounds',
          'PointNotFound',
          'ConnectionNotFound',
          'MaximumNodesExceeded',
        ],
        (exception) => planWith(() => refuses(exception))
      )

      expect(reasons.map((response) => response.status)).toEqual([
        422, 422, 422, 422,
      ])
      expect(reasons.map((response) => response.body.reason)).toEqual([
        'outsideArea',
        'noRoadNearby',
        'notConnected',
        'notConnected',
      ])
    })
  )

  testEffect('refuses a point far from any road', () =>
    Effect.gen(function* () {
      const response = yield* planWith(() =>
        paths({
          points: straight(6.24, 6.14),
          snapped: [
            [MEDELLIN.lat, MEDELLIN.lon],
            [JARDIN.lat + 0.2, JARDIN.lon],
          ],
        })
      )
      expect(response.status).toBe(422)
      expect(response.body.reason).toBe('noRoadNearby')
    })
  )

  testEffect('answers 422 when no loop works out', () =>
    Effect.gen(function* () {
      const response = yield* planWith(refusesLoop, {
        trip: { type: 'loop', distanceM: 60_000, variant: 2 },
      })
      expect(response.status).toBe(422)
    })
  )

  testEffect('answers 503 when the engine breaks or answers garbage', () =>
    Effect.gen(function* () {
      const broken = yield* planWith(() =>
        Response.json({ message: 'boom' }, { status: 500 })
      )
      const garbage = yield* planWith(() => Response.json({ paths: [{}] }))
      const odd = yield* planWith(() => new Response('<html>', { status: 400 }))
      expect([broken.status, garbage.status, odd.status]).toEqual([
        503, 503, 503,
      ])
    })
  )

  testEffect(
    'gives up on an engine that never answers',
    () =>
      Effect.gen(function* () {
        const response = yield* planWith(() => null)
        expect(response.status).toBe(503)
      }),
    20_000
  )

  testEffect('answers 503 when the server has no engine', () =>
    Effect.gen(function* () {
      const engine = routingResponds({})
      const app = yield* makeTestApp({
        databaseUrl,
        routingHttp: engine.layer,
      })
      const rider = yield* signUp(app)

      const plan = yield* app.post('/api/routes/plan', input(), rider.token)
      const places = yield* app.get(
        '/api/places?q=jardin&language=es',
        rider.token
      )

      expect([plan.status, places.status]).toEqual([503, 503])
      expect(engine.questions).toEqual([])
    })
  )

  testEffect('rejects impossible requests before asking the engine', () =>
    Effect.gen(function* () {
      const engine = routingResponds({})
      const app = yield* makeTestApp({
        databaseUrl,
        routingHttp: engine.layer,
        config: ROUTING_CONFIG,
      })
      const rider = yield* signUp(app)
      const statuses = yield* Effect.forEach(
        [
          input({ trip: { type: 'oneWay', stops: [] } }),
          input({ trip: { type: 'loop', distanceM: 5_000_000, variant: 0 } }),
          input({ origin: { lat: 91, lon: 0 } }),
        ],
        (body) =>
          app
            .post('/api/routes/plan', body, rider.token)
            .pipe(Effect.map((response) => response.status))
      )
      expect(statuses).toEqual([400, 400, 400])
      expect(engine.questions).toEqual([])
    })
  )
})

describe('limits', () => {
  testEffect('stops one rider without touching the others', () =>
    Effect.gen(function* () {
      const engine = routingResponds({
        route: () => paths({ points: straight(6.24, 6.14) }),
        places: () => Response.json({ features: [] }),
      })
      const app = yield* makeTestApp({
        databaseUrl,
        routingHttp: engine.layer,
        config: { ...ROUTING_CONFIG, ROUTING_PLANS_PER_HOUR: '2' },
      })
      const eager = yield* signUp(app)
      const calm = yield* signUp(app)

      const eagerPlans = yield* Effect.forEach([1, 2, 3], () =>
        app.post('/api/routes/plan', input(), eager.token)
      )
      const calmPlan = yield* app.post('/api/routes/plan', input(), calm.token)
      const eagerSearch = yield* app.get(
        '/api/places?q=jardin&language=es',
        eager.token
      )

      expect(eagerPlans.map((response) => response.status)).toEqual([
        200, 200, 429,
      ])
      const retryAfterS = Number(eagerPlans[2]?.body.retryAfterS)
      expect(retryAfterS).toBeGreaterThan(0)
      expect(retryAfterS).toBeLessThanOrEqual(3600)
      expect(calmPlan.status).toBe(200)
      expect(eagerSearch.status).toBe(200)
      expect(engine.questions).toHaveLength(3)
    })
  )
})

describe('search a place', () => {
  testEffect('answers places near the rider without repeated names', () =>
    Effect.gen(function* () {
      const engine = routingResponds({
        places: () =>
          Response.json({
            features: [
              feature(1, { osm_key: 'boundary', name: 'Jardín' }),
              feature(2, { name: 'Jardín', county: 'Suroeste' }),
              feature(3, { name: 'Jardín', county: 'Suroeste' }),
              feature(4, { name: 'Mirador', street: 'Carrera 5' }),
              feature(5, {}),
            ],
          }),
      })
      const app = yield* makeTestApp({
        databaseUrl,
        routingHttp: engine.layer,
        config: ROUTING_CONFIG,
      })
      const rider = yield* signUp(app)

      const response = yield* app.get(
        '/api/places?q=jard%C3%ADn&lat=6.2&lon=-75.5&language=es',
        rider.token
      )

      expect(response.status).toBe(200)
      expect(response.body).toEqual({
        data: [
          {
            id: 'N2',
            name: 'Jardín',
            area: 'Suroeste, Antioquia',
            lat: 5.5986,
            lon: -75.8194,
          },
          {
            id: 'N4',
            name: 'Mirador',
            area: 'Carrera 5, Antioquia',
            lat: 5.5986,
            lon: -75.8194,
          },
        ],
      })
      expect(Object.fromEntries(engine.searches[0] ?? [])).toMatchObject({
        q: 'jardín',
        lat: '6.2',
        lon: '-75.5',
        lang: 'es',
      })
    })
  )

  testEffect('puts the town ahead of the streets that share its name', () =>
    Effect.gen(function* () {
      const engine = routingResponds({
        places: (url) =>
          Response.json({
            features: url.searchParams.has('osm_tag')
              ? [
                  feature(1, { name: 'El Jardín' }),
                  feature(2, { name: 'Jardín' }),
                ]
              : [
                  feature(3, { osm_key: 'leisure', name: 'Jardines' }),
                  feature(2, { name: 'Jardín' }),
                ],
          }),
      })
      const app = yield* makeTestApp({
        databaseUrl,
        routingHttp: engine.layer,
        config: ROUTING_CONFIG,
      })
      const rider = yield* signUp(app)

      const response = yield* app.get(
        '/api/places?q=jardin&language=es',
        rider.token
      )

      expect(response.body).toMatchObject({
        data: [{ name: 'Jardín' }, { name: 'Jardines' }],
      })
    })
  )

  testEffect('needs an account and at least two letters', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl, config: ROUTING_CONFIG })
      const rider = yield* signUp(app)
      const anonymous = yield* app.get('/api/places?q=jardin&language=es')
      const short = yield* app.get('/api/places?q=j&language=es', rider.token)
      const down = yield* app.get(
        '/api/places?q=jardin&language=es',
        rider.token
      )
      expect([anonymous.status, short.status, down.status]).toEqual([
        401, 400, 503,
      ])
    })
  )
})
