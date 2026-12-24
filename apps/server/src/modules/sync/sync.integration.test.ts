import { describe, expect } from 'bun:test'
import { SyncChanges } from '@rodada/contracts'
import { Effect, Schema } from 'effect'
import { makeTestApp, type TestApp } from '../../../testkit/app.ts'
import { testDatabase } from '../../../testkit/database.ts'
import { testEffect } from '../../../testkit/effect.ts'
import { rideInput, signUp, stopInput } from '../../../testkit/fixtures.ts'
import { createBike, oilChange } from '../../../testkit/garage.ts'

const databaseUrl = testDatabase()

const decodeChanges = Schema.decodeUnknownSync(SyncChanges)

const pull = (
  app: TestApp,
  token: string,
  cursor: string | null = null,
  limit = 100
) =>
  app
    .get(
      `/api/sync/changes?limit=${limit}${cursor === null ? '' : `&cursor=${cursor}`}`,
      token
    )
    .pipe(Effect.map((response) => decodeChanges(response.body)))

const summary = (changes: SyncChanges) =>
  changes.data.map(({ entity, id, deleted }) => ({ entity, id, deleted }))

describe('sync changes', () => {
  testEffect('a new phone gets everything the rider saved', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const { token } = yield* signUp(app)
      const bikeId = yield* createBike(app, token)
      const entryId = crypto.randomUUID()
      const rideId = crypto.randomUUID()
      yield* app.put(`/api/garage/${entryId}`, oilChange(bikeId), token)
      yield* app.put(`/api/rides/${rideId}`, rideInput({ bikeId }), token)

      const changes = yield* pull(app, token)

      expect(changes.data).toMatchObject([
        { entity: 'bike', id: bikeId, bike: { plate: 'ABC12D', year: 2022 } },
        { entity: 'garage', id: entryId, garage: { data: { kind: 'oil' } } },
        { entity: 'ride', id: rideId, deleted: false, ride: { photos: [] } },
      ])
      expect(changes.hasMore).toBe(false)
    })
  )

  testEffect('later pulls bring only what changed, deletions included', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const { token } = yield* signUp(app)
      const bikeId = yield* createBike(app, token)
      const kept = crypto.randomUUID()
      const removed = crypto.randomUUID()
      yield* app.put(`/api/garage/${kept}`, oilChange(bikeId), token)
      yield* app.put(`/api/garage/${removed}`, oilChange(bikeId), token)
      const { cursor } = yield* pull(app, token)

      expect((yield* pull(app, token, cursor)).data).toEqual([])
      expect((yield* pull(app, token, cursor)).cursor).toBe(cursor)

      yield* app.delete(`/api/garage/${removed}`, token)
      expect(summary(yield* pull(app, token, cursor))).toEqual([
        { entity: 'garage', id: removed, deleted: true },
      ])
    })
  )

  testEffect('deleting a bike announces its garage too', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const { token } = yield* signUp(app)
      const bikeId = yield* createBike(app, token)
      const entryId = crypto.randomUUID()
      yield* app.put(`/api/garage/${entryId}`, oilChange(bikeId), token)
      const { cursor } = yield* pull(app, token)

      yield* app.delete(`/api/bikes/${bikeId}`, token)

      expect(summary(yield* pull(app, token, cursor))).toEqual(
        expect.arrayContaining([
          { entity: 'bike', id: bikeId, deleted: true },
          { entity: 'garage', id: entryId, deleted: true },
        ])
      )
    })
  )

  testEffect('a photo uploaded later marks its ride as changed', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const { token } = yield* signUp(app)
      const rideId = crypto.randomUUID()
      const stopId = crypto.randomUUID()
      yield* app.put(
        `/api/rides/${rideId}`,
        rideInput({ stops: [stopInput(stopId)] }),
        token
      )
      const { cursor } = yield* pull(app, token)
      const photoId = crypto.randomUUID()

      const upload = yield* app.fetch(
        `/api/rides/${rideId}/stops/${stopId}/photos/${photoId}`,
        {
          method: 'PUT',
          headers: {
            authorization: `Bearer ${token}`,
            'content-type': 'image/jpeg',
          },
          body: new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0xff, 0xd9]),
        }
      )

      expect(upload.status).toBe(200)
      const uploaded = yield* pull(app, token, cursor)
      expect(uploaded.data).toMatchObject([
        { id: rideId, ride: { photos: [{ id: photoId, stopId }] } },
      ])

      yield* app.delete(`/api/photos/${photoId}`, token)
      expect((yield* pull(app, token, uploaded.cursor)).data).toMatchObject([
        { id: rideId, ride: { photos: [] } },
      ])
    })
  )

  testEffect('pages with a cursor and never mixes riders', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const rider = yield* signUp(app)
      const other = yield* signUp(app)
      yield* createBike(app, other.token)
      const ids = [
        yield* createBike(app, rider.token),
        yield* createBike(app, rider.token),
        yield* createBike(app, rider.token),
      ]

      const first = yield* pull(app, rider.token, null, 2)
      const second = yield* pull(app, rider.token, first.cursor, 2)

      expect(first.hasMore).toBe(true)
      expect(second.hasMore).toBe(false)
      expect([...first.data, ...second.data].map(({ id }) => id)).toEqual(ids)
      const invalid = yield* app.get(
        '/api/sync/changes?cursor=nope',
        rider.token
      )
      expect(invalid.status).toBe(400)
    })
  )
})
