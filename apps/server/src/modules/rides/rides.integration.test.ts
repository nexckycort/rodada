import { describe, expect } from 'bun:test'
import { Effect, Schema } from 'effect'
import { makeTestApp, type TestResponse } from '../../../testkit/app.ts'
import { testDatabase } from '../../../testkit/database.ts'
import { testEffect } from '../../../testkit/effect.ts'
import { rideInput, signUp, stopInput } from '../../../testkit/fixtures.ts'

const databaseUrl = testDatabase()

const decodePage = Schema.decodeUnknownEffect(
  Schema.Struct({
    data: Schema.Array(Schema.Struct({ id: Schema.String })),
    nextCursor: Schema.NullOr(Schema.String),
  })
)

describe('PUT /api/rides/:id', () => {
  testEffect('stores the ride once however many times it syncs', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const rider = yield* signUp(app)
      const id = crypto.randomUUID()
      const ride = rideInput({ stops: [stopInput(crypto.randomUUID())] })

      const first = yield* app.put(`/api/rides/${id}`, ride, rider.token)
      const second = yield* app.put(`/api/rides/${id}`, ride, rider.token)
      const list = yield* app.get('/api/rides', rider.token)

      expect(first.status).toBe(200)
      expect(second.status).toBe(200)
      expect(first.body).toMatchObject({
        id,
        ...ride,
        stops: [{ ...ride.stops[0], photos: [] }],
      })
      expect(list.body.data).toHaveLength(1)
    })
  )

  testEffect('replaces the stops with the ones the app sends', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const rider = yield* signUp(app)
      const id = crypto.randomUUID()
      const kept = stopInput(crypto.randomUUID())
      yield* app.put(
        `/api/rides/${id}`,
        rideInput({ stops: [kept, stopInput(crypto.randomUUID())] }),
        rider.token
      )

      const response = yield* app.put(
        `/api/rides/${id}`,
        rideInput({ stops: [{ ...kept, kind: 'food', note: 'Almuerzo' }] }),
        rider.token
      )

      expect(response.body.stops).toEqual([
        { ...kept, kind: 'food', note: 'Almuerzo', photos: [] },
      ])
    })
  )

  testEffect('links the bike only when it belongs to the rider', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const rider = yield* signUp(app)
      const bikeId = crypto.randomUUID()
      yield* app.put(
        `/api/bikes/${bikeId}`,
        {
          name: 'La negra',
          brand: null,
          model: null,
          cc: 150,
          odometerKm: 1000,
          kmPerLiter: null,
          fuelPricePerLiter: null,
          fuelUnit: 'gallon',
          plate: null,
          year: null,
          tankLiters: null,
        },
        rider.token
      )

      const own = yield* app.put(
        `/api/rides/${crypto.randomUUID()}`,
        rideInput({ bikeId }),
        rider.token
      )
      const unknown = yield* app.put(
        `/api/rides/${crypto.randomUUID()}`,
        rideInput({ bikeId: crypto.randomUUID() }),
        rider.token
      )

      expect(own.body.bikeId).toBe(bikeId)
      expect(unknown.body.bikeId).toBeNull()
    })
  )

  testEffect('rejects an invalid ride with 400', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const rider = yield* signUp(app)

      const response = yield* app.put(
        `/api/rides/${crypto.randomUUID()}`,
        { ...rideInput(), startedAt: 'ayer' },
        rider.token
      )

      expect(response.status).toBe(400)
      expect(response.body._tag).toBe('InvalidRequest')
    })
  )
})

describe('another rider', () => {
  testEffect('cannot read, overwrite or delete a ride that is not theirs', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const owner = yield* signUp(app)
      const stranger = yield* signUp(app)
      const id = crypto.randomUUID()
      yield* app.put(`/api/rides/${id}`, rideInput(), owner.token)

      const read = yield* app.get(`/api/rides/${id}`, stranger.token)
      const overwrite = yield* app.put(
        `/api/rides/${id}`,
        { ...rideInput(), title: 'Mía' },
        stranger.token
      )
      const remove = yield* app.delete(`/api/rides/${id}`, stranger.token)
      const list = yield* app.get('/api/rides', stranger.token)
      const stillThere = yield* app.get(`/api/rides/${id}`, owner.token)

      expect(read.status).toBe(404)
      expect(read.body).toEqual({ _tag: 'RideNotFound' })
      expect(overwrite.status).toBe(404)
      expect(remove.status).toBe(404)
      expect(list.body.data).toEqual([])
      expect(stillThere.body.title).toBe('Rodada a La Calera')
    })
  )
})

describe('GET /api/rides', () => {
  testEffect('walks every page once, most recent first', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const rider = yield* signUp(app)
      const day = 86_400_000
      const startedAts = Array.from(
        { length: 5 },
        (_, index) => Date.UTC(2026, 9, 1) + index * day
      )
      const ids = yield* Effect.forEach(startedAts, (startedAt) =>
        Effect.gen(function* () {
          const id = crypto.randomUUID()
          yield* app.put(
            `/api/rides/${id}`,
            rideInput({ startedAt }),
            rider.token
          )
          return id
        })
      )

      const seen: string[] = []
      let cursor: string | null = null
      do {
        const response: TestResponse = yield* app.get(
          `/api/rides?limit=2${cursor ? `&cursor=${cursor}` : ''}`,
          rider.token
        )
        const page = yield* decodePage(response.body)
        expect(page.data.length).toBeLessThanOrEqual(2)
        seen.push(...page.data.map((ride) => ride.id))
        cursor = page.nextCursor
      } while (cursor)

      expect(seen).toEqual([...ids].reverse())
    })
  )

  testEffect('rejects a cursor it did not issue', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const rider = yield* signUp(app)

      const response = yield* app.get('/api/rides?cursor=nope', rider.token)

      expect(response.status).toBe(400)
      expect(response.body).toEqual({ _tag: 'InvalidCursor' })
    })
  )
})

describe('DELETE /api/rides/:id', () => {
  testEffect('removes the ride', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const rider = yield* signUp(app)
      const id = crypto.randomUUID()
      yield* app.put(`/api/rides/${id}`, rideInput(), rider.token)

      expect((yield* app.delete(`/api/rides/${id}`, rider.token)).status).toBe(
        204
      )
      expect((yield* app.get(`/api/rides/${id}`, rider.token)).status).toBe(404)
    })
  )
})

describe('GET /api/rides/totals', () => {
  testEffect('adds up the rides in the range', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const rider = yield* signUp(app)
      const now = Date.now()
      yield* app.put(
        `/api/rides/${crypto.randomUUID()}`,
        rideInput({ startedAt: now - 60_000 }),
        rider.token
      )
      yield* app.put(
        `/api/rides/${crypto.randomUUID()}`,
        rideInput({ startedAt: now - 120_000 }),
        rider.token
      )
      yield* app.put(
        `/api/rides/${crypto.randomUUID()}`,
        rideInput({ startedAt: Date.UTC(2020, 0, 1) }),
        rider.token
      )

      const week = yield* app.get(
        '/api/rides/totals?range=week&timeZone=America/Bogota',
        rider.token
      )
      const all = yield* app.get('/api/rides/totals?range=all', rider.token)

      expect(week.status).toBe(200)
      expect(week.body).toMatchObject({
        range: 'week',
        since: expect.any(Number),
        rideCount: 2,
        distanceM: 84_000,
        movingS: 6000,
        elevationGainM: 1000,
        maxKmh: 96,
      })
      expect(all.body).toMatchObject({
        range: 'all',
        since: null,
        rideCount: 3,
      })
    })
  )

  testEffect('answers zeros for a rider without rides', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const rider = yield* signUp(app)

      const response = yield* app.get(
        '/api/rides/totals?range=year',
        rider.token
      )

      expect(response.body).toMatchObject({ rideCount: 0, distanceM: 0 })
    })
  )
})
