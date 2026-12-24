import { describe, expect } from 'bun:test'
import { GarageEntry } from '@rodada/contracts'
import { Effect, Schema } from 'effect'
import { makeTestApp } from '../../../testkit/app.ts'
import { testDatabase } from '../../../testkit/database.ts'
import { testEffect } from '../../../testkit/effect.ts'
import { signUp } from '../../../testkit/fixtures.ts'
import { createBike, oilChange } from '../../../testkit/garage.ts'

const databaseUrl = testDatabase()

const decodePage = Schema.decodeUnknownSync(
  Schema.Struct({
    data: Schema.Array(GarageEntry),
    nextCursor: Schema.NullOr(Schema.String),
  })
)

const ENTRIES = [
  {
    type: 'fuel',
    filledAt: 1,
    odometerKm: 12_100,
    liters: 9.5,
    total: { amount: 38_000, currency: 'COP' },
    fullTank: true,
    missedPrevious: false,
    station: 'Terpel',
  },
  {
    type: 'expense',
    category: 'parking',
    spentAt: 1,
    amount: { amount: 4_000, currency: 'COP' },
    note: null,
  },
  {
    type: 'document',
    kind: 'soat',
    name: null,
    expiresOn: '2027-09-05',
    cost: null,
    note: null,
  },
  {
    type: 'plan',
    kind: 'oil',
    name: null,
    everyKm: 3_000,
    everyMonths: 6,
    enabled: true,
  },
]

describe('garage', () => {
  testEffect('stores every kind of entry and reads it back', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const { token } = yield* signUp(app)
      const bikeId = yield* createBike(app, token)

      yield* Effect.forEach(ENTRIES, (data, index) =>
        app.put(
          `/api/garage/${crypto.randomUUID()}`,
          { bikeId, editedAt: index, data },
          token
        )
      )

      const page = decodePage(
        (yield* app.get(`/api/bikes/${bikeId}/garage`, token)).body
      )
      expect(page.data.map((entry): unknown => entry.data)).toEqual(
        ENTRIES.toReversed()
      )
    })
  )

  testEffect("a rider never touches another rider's garage", () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const owner = yield* signUp(app)
      const stranger = yield* signUp(app)
      const bikeId = yield* createBike(app, owner.token)
      const strangerBike = yield* createBike(app, stranger.token)
      const id = crypto.randomUUID()
      yield* app.put(`/api/garage/${id}`, oilChange(bikeId), owner.token)

      const statuses = yield* Effect.forEach(
        [
          app.get(`/api/bikes/${bikeId}/garage`, stranger.token),
          app.put(`/api/garage/${id}`, oilChange(bikeId), stranger.token),
          app.put(`/api/garage/${id}`, oilChange(strangerBike), stranger.token),
          app.delete(`/api/garage/${id}`, stranger.token),
        ],
        Effect.map((response) => response.status)
      )

      expect(statuses).toEqual([404, 404, 404, 404])
      const page = yield* app.get(`/api/bikes/${bikeId}/garage`, owner.token)
      expect(decodePage(page.body).data).toHaveLength(1)
    })
  )

  testEffect('keeps the newest edit when an old one arrives late', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const { token } = yield* signUp(app)
      const bikeId = yield* createBike(app, token)
      const path = `/api/garage/${crypto.randomUUID()}`

      yield* app.put(
        path,
        oilChange(bikeId, { editedAt: 200, odometerKm: 12_300 }),
        token
      )
      const late = yield* app.put(
        path,
        oilChange(bikeId, { editedAt: 100, odometerKm: 1 }),
        token
      )

      expect(late.status).toBe(200)
      expect(late.body).toMatchObject({
        editedAt: 200,
        data: { odometerKm: 12_300 },
      })
    })
  )

  testEffect('paginates the last edited first with a cursor', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const { token } = yield* signUp(app)
      const bikeId = yield* createBike(app, token)
      yield* Effect.forEach([1, 2, 3], (editedAt) =>
        app.put(
          `/api/garage/${crypto.randomUUID()}`,
          oilChange(bikeId, { editedAt }),
          token
        )
      )

      const first = decodePage(
        (yield* app.get(`/api/bikes/${bikeId}/garage?limit=2`, token)).body
      )
      const second = decodePage(
        (yield* app.get(
          `/api/bikes/${bikeId}/garage?limit=2&cursor=${first.nextCursor}`,
          token
        )).body
      )

      expect(first.data.map((entry) => entry.editedAt)).toEqual([3, 2])
      expect(second.data.map((entry) => entry.editedAt)).toEqual([1])
      expect(second.nextCursor).toBeNull()
    })
  )
})
