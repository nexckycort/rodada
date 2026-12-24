import { describe, expect } from 'bun:test'
import { Effect } from 'effect'
import { makeTestApp, type TestApp } from '../../../testkit/app.ts'
import { testDatabase } from '../../../testkit/database.ts'
import { testEffect } from '../../../testkit/effect.ts'
import { rideInput, signUp, stopInput } from '../../../testkit/fixtures.ts'

const databaseUrl = testDatabase()

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 0xff, 0xd9])

const rideWithStop = Effect.fn(function* (app: TestApp, token: string) {
  const rideId = crypto.randomUUID()
  const stopId = crypto.randomUUID()
  yield* app.put(
    `/api/rides/${rideId}`,
    rideInput({ stops: [stopInput(stopId)] }),
    token
  )
  return { rideId, stopId }
})

const upload = (
  app: TestApp,
  token: string,
  target: { rideId: string; stopId: string; photoId: string },
  body: Uint8Array<ArrayBuffer> = JPEG
) =>
  app.fetch(
    `/api/rides/${target.rideId}/stops/${target.stopId}/photos/${target.photoId}`,
    {
      method: 'PUT',
      headers: {
        authorization: `Bearer ${token}`,
        'content-type': 'image/jpeg',
      },
      body,
    }
  )

const download = (app: TestApp, token: string, photoId: string) =>
  app.fetch(`/api/photos/${photoId}`, {
    headers: { authorization: `Bearer ${token}` },
  })

describe('stop photos', () => {
  testEffect('uploads a photo and serves it back to its owner', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const rider = yield* signUp(app)
      const target = {
        ...(yield* rideWithStop(app, rider.token)),
        photoId: crypto.randomUUID(),
      }

      const uploaded = yield* upload(app, rider.token, target)
      const ride = yield* app.get(`/api/rides/${target.rideId}`, rider.token)
      const served = yield* download(app, rider.token, target.photoId)

      expect(uploaded.status).toBe(200)
      expect(yield* Effect.promise(() => uploaded.json())).toEqual({
        id: target.photoId,
        url: `/api/photos/${target.photoId}`,
      })
      expect(ride.body.stops).toMatchObject([
        {
          photos: [
            { id: target.photoId, url: `/api/photos/${target.photoId}` },
          ],
        },
      ])
      expect(served.status).toBe(200)
      expect(served.headers.get('content-type')).toBe('image/jpeg')
      expect(
        new Uint8Array(yield* Effect.promise(() => served.arrayBuffer()))
      ).toEqual(JPEG)
    })
  )

  testEffect('keeps photos private to their owner', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const owner = yield* signUp(app)
      const stranger = yield* signUp(app)
      const target = {
        ...(yield* rideWithStop(app, owner.token)),
        photoId: crypto.randomUUID(),
      }
      yield* upload(app, owner.token, target)

      expect(
        (yield* download(app, stranger.token, target.photoId)).status
      ).toBe(404)
      expect(
        (yield* upload(
          app,
          stranger.token,
          target,
          new Uint8Array([0xff, 0xd8])
        )).status
      ).toBe(404)
      const served = yield* download(app, owner.token, target.photoId)
      expect(
        new Uint8Array(yield* Effect.promise(() => served.arrayBuffer()))
      ).toEqual(JPEG)
    })
  )

  testEffect('only the owner can delete a photo', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const owner = yield* signUp(app)
      const stranger = yield* signUp(app)
      const target = {
        ...(yield* rideWithStop(app, owner.token)),
        photoId: crypto.randomUUID(),
      }
      const path = `/api/photos/${target.photoId}`
      yield* upload(app, owner.token, target)

      expect((yield* app.delete(path, stranger.token)).status).toBe(404)
      expect((yield* app.delete(path, owner.token)).status).toBe(204)
      expect((yield* download(app, owner.token, target.photoId)).status).toBe(
        404
      )
    })
  )

  testEffect('rejects a photo for a stop the ride does not have', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const rider = yield* signUp(app)
      const { rideId } = yield* rideWithStop(app, rider.token)

      const response = yield* upload(app, rider.token, {
        rideId,
        stopId: crypto.randomUUID(),
        photoId: crypto.randomUUID(),
      })

      expect(response.status).toBe(404)
    })
  )

  testEffect('rejects photos over 8 MB', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const rider = yield* signUp(app)
      const target = {
        ...(yield* rideWithStop(app, rider.token)),
        photoId: crypto.randomUUID(),
      }

      const response = yield* upload(
        app,
        rider.token,
        target,
        new Uint8Array(8 * 1024 * 1024 + 1)
      )

      expect(response.status).toBe(413)
    })
  )

  testEffect('drops the photo when its stop is removed from the ride', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const rider = yield* signUp(app)
      const target = {
        ...(yield* rideWithStop(app, rider.token)),
        photoId: crypto.randomUUID(),
      }
      yield* upload(app, rider.token, target)

      yield* app.put(`/api/rides/${target.rideId}`, rideInput(), rider.token)

      expect((yield* download(app, rider.token, target.photoId)).status).toBe(
        404
      )
    })
  )
})
