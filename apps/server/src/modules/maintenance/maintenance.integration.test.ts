import { describe, expect } from 'bun:test'
import { MaintenanceRecord } from '@rodada/contracts'
import { Effect, Schema } from 'effect'
import { makeTestApp } from '../../../testkit/app.ts'
import { testDatabase } from '../../../testkit/database.ts'
import { testEffect } from '../../../testkit/effect.ts'
import { signUp } from '../../../testkit/fixtures.ts'

const databaseUrl = testDatabase()

const decodePage = Schema.decodeUnknownSync(
  Schema.Struct({
    data: Schema.Array(MaintenanceRecord),
    nextCursor: Schema.NullOr(Schema.String),
  })
)

const BIKE = {
  name: 'La Negra',
  brand: 'Yamaha',
  model: 'FZ',
  cc: 150,
  odometerKm: 12_400,
  kmPerLiter: 38,
  fuelPricePerLiter: null,
  fuelUnit: 'liter',
}

const record = (overrides: Record<string, unknown> = {}) => ({
  kind: 'oil',
  performedAt: Date.UTC(2026, 9, 10),
  odometerKm: 11_200,
  note: null,
  ...overrides,
})

const createBike = (app: Parameters<typeof signUp>[0], token: string) => {
  const id = crypto.randomUUID()
  return app
    .put(`/api/bikes/${id}`, BIKE, token)
    .pipe(Effect.as(`/api/bikes/${id}`))
}

const decodeRecord = Schema.decodeUnknownSync(MaintenanceRecord)

const day = (n: number) => Date.UTC(2026, 8, n)

describe('maintenance', () => {
  testEffect("a rider never sees another rider's maintenance", () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const owner = yield* signUp(app)
      const stranger = yield* signUp(app)
      const bike = yield* createBike(app, owner.token)
      const id = crypto.randomUUID()

      const attempts = yield* Effect.forEach(
        [
          app.put(`${bike}/maintenance/${id}`, record(), stranger.token),
          app.get(`${bike}/maintenance`, stranger.token),
          app.delete(`${bike}/maintenance/${id}`, stranger.token),
        ],
        (response) => Effect.map(response, (r) => r.status)
      )

      expect(attempts).toEqual([404, 404, 404])
    })
  )

  testEffect('creates, reads and deletes a record', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const rider = yield* signUp(app)
      const bike = yield* createBike(app, rider.token)

      const created = decodeRecord(
        (yield* app.put(
          `${bike}/maintenance/${crypto.randomUUID()}`,
          record(),
          rider.token
        )).body
      )
      expect(created).toMatchObject({
        kind: 'oil',
        odometerKm: 11_200,
        note: null,
      })

      const list = yield* app.get(`${bike}/maintenance`, rider.token)
      expect(list.status).toBe(200)
      const page = decodePage(list.body)
      expect(page.data).toHaveLength(1)
      expect(page.nextCursor).toBeNull()

      const removed = yield* app.delete(
        `${bike}/maintenance/${created.id}`,
        rider.token
      )
      expect(removed.status).toBe(204)
      expect((yield* app.get(`${bike}/maintenance`, rider.token)).body).toEqual(
        {
          data: [],
          nextCursor: null,
        }
      )
    })
  )

  testEffect('upserts the same id in place', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const rider = yield* signUp(app)
      const bike = yield* createBike(app, rider.token)
      const id = crypto.randomUUID()

      yield* app.put(`${bike}/maintenance/${id}`, record(), rider.token)
      const updated = yield* app.put(
        `${bike}/maintenance/${id}`,
        record({ note: 'Filtro cambiado', odometerKm: 11_300 }),
        rider.token
      )

      expect(updated.status).toBe(200)
      expect(updated.body).toMatchObject({ note: 'Filtro cambiado' })
      const page = decodePage(
        (yield* app.get(`${bike}/maintenance`, rider.token)).body
      )
      expect(page.data).toHaveLength(1)
    })
  )

  testEffect('paginates newest first with a cursor', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const rider = yield* signUp(app)
      const bike = yield* createBike(app, rider.token)
      for (const n of [1, 2, 3]) {
        yield* app.put(
          `${bike}/maintenance/${crypto.randomUUID()}`,
          record({ performedAt: day(n), odometerKm: n }),
          rider.token
        )
      }

      const first = decodePage(
        (yield* app.get(`${bike}/maintenance?limit=2`, rider.token)).body
      )
      expect(first.data.map((r) => r.odometerKm)).toEqual([3, 2])
      const cursor = first.nextCursor
      if (cursor === null) throw new Error('expected a next cursor')

      const second = decodePage(
        (yield* app.get(
          `${bike}/maintenance?limit=2&cursor=${encodeURIComponent(cursor)}`,
          rider.token
        )).body
      )
      expect(second.data.map((r) => r.odometerKm)).toEqual([1])
      expect(second.nextCursor).toBeNull()

      expect(
        (yield* app.get(`${bike}/maintenance?cursor=not-a-cursor`, rider.token))
          .status
      ).toBe(400)
    })
  )
})
