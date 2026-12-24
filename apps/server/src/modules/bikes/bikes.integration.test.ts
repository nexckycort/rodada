import { describe, expect } from 'bun:test'
import { Effect } from 'effect'
import { makeTestApp } from '../../../testkit/app.ts'
import { testDatabase } from '../../../testkit/database.ts'
import { testEffect } from '../../../testkit/effect.ts'
import { signUp } from '../../../testkit/fixtures.ts'

const databaseUrl = testDatabase()

const bike = {
  name: 'La negra',
  brand: 'Yamaha',
  model: 'FZ 2.0',
  cc: 150,
  odometerKm: 12_000,
  kmPerLiter: 38,
  fuelPricePerLiter: { amount: 4200, currency: 'COP' },
  fuelUnit: 'gallon',
  plate: null,
  year: null,
  tankLiters: null,
}

describe('bikes', () => {
  testEffect('creates, updates, lists and deletes a bike', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const rider = yield* signUp(app)
      const id = crypto.randomUUID()

      const created = yield* app.put(`/api/bikes/${id}`, bike, rider.token)
      const updated = yield* app.put(
        `/api/bikes/${id}`,
        { ...bike, odometerKm: 12_500, fuelPricePerLiter: null },
        rider.token
      )
      const list = yield* app.get('/api/bikes', rider.token)

      expect(created.status).toBe(200)
      expect(created.body).toMatchObject({ id, ...bike })
      expect(list.body.data).toEqual([updated.body])
      expect(updated.body).toMatchObject({
        odometerKm: 12_500,
        fuelPricePerLiter: null,
      })

      expect((yield* app.delete(`/api/bikes/${id}`, rider.token)).status).toBe(
        204
      )
      expect((yield* app.get('/api/bikes', rider.token)).body.data).toEqual([])
    })
  )

  testEffect('keeps each rider to their own bikes', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const owner = yield* signUp(app)
      const stranger = yield* signUp(app)
      const id = crypto.randomUUID()
      yield* app.put(`/api/bikes/${id}`, bike, owner.token)

      const overwrite = yield* app.put(
        `/api/bikes/${id}`,
        { ...bike, name: 'Mía' },
        stranger.token
      )
      const remove = yield* app.delete(`/api/bikes/${id}`, stranger.token)

      expect(overwrite.status).toBe(404)
      expect(remove.status).toBe(404)
      expect((yield* app.get('/api/bikes', stranger.token)).body.data).toEqual(
        []
      )
      expect(
        (yield* app.get('/api/bikes', owner.token)).body.data
      ).toMatchObject([{ id, name: 'La negra' }])
    })
  )
})
