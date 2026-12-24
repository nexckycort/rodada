import { describe, expect } from 'bun:test'
import { Fine } from '@rodada/contracts'
import { Effect, Schema } from 'effect'
import { makeTestApp } from '../../../testkit/app.ts'
import { testDatabase } from '../../../testkit/database.ts'
import { testEffect } from '../../../testkit/effect.ts'
import { signUp } from '../../../testkit/fixtures.ts'
import { runtResponds } from '../../../testkit/runt.ts'
import { simitFine, simitResponds } from '../../../testkit/simit.ts'

const databaseUrl = testDatabase()

const decodePage = Schema.decodeUnknownSync(
  Schema.Struct({
    data: Schema.Array(Fine),
    nextCursor: Schema.NullOr(Schema.String),
  })
)

const RENEWED = {
  soat: ['2027-03-14T00:00:00.000-05:00'],
  inspections: ['2027-06-02T00:00:00.000-05:00'],
}

const OWNER = { documentType: 'cc', document: '1020304050' } as const
const PLATE = 'XYZ78D'

const bikeOf = (app: Parameters<typeof signUp>[0], token: string) => {
  const id = crypto.randomUUID()
  return app
    .put(
      `/api/bikes/${id}`,
      {
        name: 'La negra',
        brand: 'Yamaha',
        model: 'FZ',
        cc: 150,
        odometerKm: 12_000,
        kmPerLiter: 38,
        fuelPricePerLiter: null,
        fuelUnit: 'liter',
        plate: null,
        year: null,
        tankLiters: null,
      },
      token
    )
    .pipe(Effect.as(`/api/bikes/${id}`))
}

const registerPlate = (
  app: Parameters<typeof signUp>[0],
  bike: string,
  token: string
) =>
  app.post(`${bike}/documents/refresh`, { plate: PLATE, owner: OWNER }, token)

describe('bike fines', () => {
  testEffect("a rider never queries SIMIT for another rider's bike", () =>
    Effect.gen(function* () {
      const simit = simitResponds(() => [simitFine('C1')])
      const app = yield* makeTestApp({
        databaseUrl,
        runtHttp: runtResponds(RENEWED).layer,
        simitHttp: simit.layer,
      })
      const owner = yield* signUp(app)
      const stranger = yield* signUp(app)
      const bike = yield* bikeOf(app, owner.token)

      const attempts = yield* Effect.forEach(
        [
          app.get(`${bike}/fines/summary`, stranger.token),
          app.get(`${bike}/fines`, stranger.token),
          app.post(`${bike}/fines/refresh`, {}, stranger.token),
        ],
        (response) => Effect.map(response, (r) => r.status)
      )

      expect(attempts).toEqual([404, 404, 404])
      expect(simit.queries).toEqual([])
    })
  )

  testEffect('answers an empty summary before the first refresh', () =>
    Effect.gen(function* () {
      const simit = simitResponds(() => [simitFine('C1')])
      const app = yield* makeTestApp({
        databaseUrl,
        simitHttp: simit.layer,
      })
      const rider = yield* signUp(app)
      const bike = yield* bikeOf(app, rider.token)

      const summary = yield* app.get(`${bike}/fines/summary`, rider.token)
      const list = yield* app.get(`${bike}/fines`, rider.token)

      expect(summary.status).toBe(200)
      expect(summary.body).toEqual({
        count: 0,
        total: 0,
        overdueCount: 0,
        overdueTotal: 0,
        checkedAt: null,
      })
      expect(list.status).toBe(200)
      expect(list.body).toEqual({ data: [], nextCursor: null })
      expect(simit.queries).toEqual([])
    })
  )

  testEffect('refuses to consult SIMIT before the plate is registered', () =>
    Effect.gen(function* () {
      const simit = simitResponds(() => [simitFine('C1')])
      const app = yield* makeTestApp({
        databaseUrl,
        simitHttp: simit.layer,
      })
      const rider = yield* signUp(app)
      const bike = yield* bikeOf(app, rider.token)

      const response = yield* app.post(`${bike}/fines/refresh`, {}, rider.token)

      expect(response.status).toBe(422)
      expect(simit.queries).toEqual([])
    })
  )

  testEffect('consults SIMIT, stores the statement and reads it back', () =>
    Effect.gen(function* () {
      const simit = simitResponds(() => [
        simitFine('C1', { estadoCartera: 'En cobro coactivo' }),
        simitFine('C2', { fechaComparendo: '01/06/2026 08:00:00' }),
      ])
      const app = yield* makeTestApp({
        databaseUrl,
        runtHttp: runtResponds(RENEWED).layer,
        simitHttp: simit.layer,
      })
      const rider = yield* signUp(app)
      const bike = yield* bikeOf(app, rider.token)
      yield* registerPlate(app, bike, rider.token)

      const refreshed = yield* app.post(
        `${bike}/fines/refresh`,
        {},
        rider.token
      )

      expect(refreshed.status).toBe(200)
      expect(refreshed.body).toMatchObject({
        count: 2,
        total: 1_208_000,
        overdueCount: 1,
        overdueTotal: 604_000,
        checkedAt: expect.any(Number),
      })
      expect(simit.queries).toEqual([
        { plate: PLATE, proof: expect.any(String) },
      ])

      const summary = yield* app.get(`${bike}/fines/summary`, rider.token)
      expect(summary.body).toEqual(refreshed.body)

      const list = yield* app.get(`${bike}/fines`, rider.token)
      expect(list.status).toBe(200)
      const stored = decodePage(list.body)
      expect(stored.data.map((fine) => fine.id)).toEqual(['C1', 'C2'])
      expect(stored.data[0]?.overdue).toBe(true)
      expect(simit.queries).toHaveLength(1)
    })
  )

  testEffect('paginates the stored fines with a cursor', () =>
    Effect.gen(function* () {
      const simit = simitResponds(() =>
        ['C1', 'C2', 'C3'].map((number) => simitFine(number))
      )
      const app = yield* makeTestApp({
        databaseUrl,
        runtHttp: runtResponds(RENEWED).layer,
        simitHttp: simit.layer,
      })
      const rider = yield* signUp(app)
      const bike = yield* bikeOf(app, rider.token)
      yield* registerPlate(app, bike, rider.token)
      yield* app.post(`${bike}/fines/refresh`, {}, rider.token)

      const first = yield* app.get(`${bike}/fines?limit=2`, rider.token)
      const firstPage = decodePage(first.body)
      expect(firstPage.data.map((fine) => fine.id)).toEqual(['C1', 'C2'])
      const cursor = firstPage.nextCursor
      if (cursor === null) {
        throw new Error('expected a next cursor for the second page')
      }

      const second = yield* app.get(
        `${bike}/fines?limit=2&cursor=${encodeURIComponent(cursor)}`,
        rider.token
      )
      const secondPage = decodePage(second.body)
      expect(secondPage.data.map((fine) => fine.id)).toEqual(['C3'])
      expect(secondPage.nextCursor).toBeNull()

      const invalid = yield* app.get(
        `${bike}/fines?cursor=not-a-cursor`,
        rider.token
      )
      expect(invalid.status).toBe(400)
    })
  )

  testEffect('sends SIMIT the rider IP the Cloudflare saw', () =>
    Effect.gen(function* () {
      const simit = simitResponds(() => [])
      const app = yield* makeTestApp({
        databaseUrl,
        runtHttp: runtResponds(RENEWED).layer,
        simitHttp: simit.layer,
        peerAddress: '162.158.12.7',
      })
      const rider = yield* signUp(app)
      const bike = yield* bikeOf(app, rider.token)
      yield* registerPlate(app, bike, rider.token)

      const refreshed = yield* app.fetch(`${bike}/fines/refresh`, {
        method: 'POST',
        headers: {
          authorization: `Bearer ${rider.token}`,
          'content-type': 'application/json',
          'x-forwarded-for': '6.6.6.6, 181.50.1.2',
        },
        body: '{}',
      })

      expect(refreshed.status).toBe(200)
      expect(new Set(simit.forwardedFor)).toEqual(new Set(['181.50.1.2']))
    })
  )

  testEffect('answers 503 when SIMIT is unreachable', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({
        databaseUrl,
        runtHttp: runtResponds(RENEWED).layer,
      })
      const rider = yield* signUp(app)
      const bike = yield* bikeOf(app, rider.token)
      yield* registerPlate(app, bike, rider.token)

      const response = yield* app.post(`${bike}/fines/refresh`, {}, rider.token)

      expect(response.status).toBe(503)
    })
  )
})
