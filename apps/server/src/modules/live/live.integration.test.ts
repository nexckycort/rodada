import { describe, expect } from 'bun:test'
import { LiveShare } from '@rodada/contracts'
import { Effect, Schema } from 'effect'
import { type TestApp, makeTestApp } from '../../../testkit/app.ts'
import { onDatabase, testDatabase } from '../../../testkit/database.ts'
import { testEffect } from '../../../testkit/effect.ts'
import { signUp } from '../../../testkit/fixtures.ts'

const databaseUrl = testDatabase()

const decodeShare = Schema.decodeUnknownSync(LiveShare)

const HOUR = 3_600_000

const startShare = Effect.fn(function* (
  app: TestApp,
  token: string,
  id: string = crypto.randomUUID()
) {
  const share = decodeShare((yield* app.put(`/api/live/${id}`, {}, token)).body)
  return { ...share, page: new URL(share.url).pathname }
})

const position = (at = Date.now(), lat = 4.65) => ({ lat, lon: -74.05, at })

describe('live location', () => {
  testEffect(
    'whoever has the link sees the last position without an account',
    () =>
      Effect.gen(function* () {
        const app = yield* makeTestApp({ databaseUrl })
        const { token } = yield* signUp(app)
        const share = yield* startShare(app, token)

        const waiting = yield* app.get(`${share.page}/position`)
        const moved = yield* app.put(
          `/api/live/${share.id}/position`,
          position(Date.now() - 90_000),
          token
        )
        const seen = yield* app.get(`${share.page}/position`)

        expect(waiting.body).toEqual({ name: 'Rider', position: null })
        expect(moved.status).toBe(204)
        expect(seen.headers.get('cache-control')).toBe('no-store')
        expect(seen.body).toMatchObject({
          name: 'Rider',
          position: { lat: 4.65, lon: -74.05 },
        })
        const page = yield* app.fetch(share.page)
        expect(page.headers.get('content-type')).toContain('text/html')
        expect(page.headers.get('referrer-policy')).toBe('no-referrer')
      })
  )

  testEffect('the link lasts twelve hours and a retry keeps the same one', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const { token } = yield* signUp(app)
      const first = yield* startShare(app, token)
      const retry = yield* startShare(app, token, first.id)

      expect(retry).toEqual(first)
      expect(first.url).not.toContain(first.id)
      expect(Math.abs(first.expiresAt - Date.now() - 12 * HOUR)).toBeLessThan(
        60_000
      )
    })
  )

  testEffect('a position that arrives late never replaces a newer one', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const { token } = yield* signUp(app)
      const share = yield* startShare(app, token)
      const path = `/api/live/${share.id}/position`
      const now = Date.now()

      yield* app.put(path, position(now, 5), token)
      const late = yield* app.put(path, position(now - 60_000, 1), token)

      expect(late.status).toBe(204)
      const seen = yield* app.get(`${share.page}/position`)
      expect(seen.body).toMatchObject({ position: { lat: 5 } })
    })
  )

  testEffect(
    'stopping erases it, and a late position does not bring it back',
    () =>
      Effect.gen(function* () {
        const app = yield* makeTestApp({ databaseUrl })
        const { token } = yield* signUp(app)
        const share = yield* startShare(app, token)
        yield* app.put(`/api/live/${share.id}/position`, position(), token)

        const statuses = yield* Effect.forEach(
          [
            app.delete(`/api/live/${share.id}`, token),
            app.put(`/api/live/${share.id}/position`, position(), token),
            app.get(`${share.page}/position`),
            app.delete(`/api/live/${share.id}`, token),
          ],
          Effect.map((response) => response.status)
        )

        expect(statuses).toEqual([204, 404, 404, 404])
      })
  )

  testEffect('an expired link shows nothing and takes no positions', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const { token } = yield* signUp(app)
      const share = yield* startShare(app, token)
      yield* app.put(`/api/live/${share.id}/position`, position(), token)
      yield* Effect.promise(() =>
        onDatabase(
          databaseUrl,
          (sql) =>
            sql`UPDATE live_shares SET expires_at = now() WHERE id = ${share.id}`
        )
      )

      const seen = yield* app.get(`${share.page}/position`)
      const moved = yield* app.put(
        `/api/live/${share.id}/position`,
        position(),
        token
      )

      expect([seen.status, moved.status]).toEqual([404, 404])
    })
  )

  testEffect('a new share ends the previous one', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const { token } = yield* signUp(app)
      const first = yield* startShare(app, token)
      const second = yield* startShare(app, token)

      expect((yield* app.get(`${first.page}/position`)).status).toBe(404)
      expect((yield* app.get(`${second.page}/position`)).status).toBe(200)
    })
  )

  testEffect("a rider never touches another rider's share", () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const owner = yield* signUp(app)
      const stranger = yield* signUp(app)
      const share = yield* startShare(app, owner.token)

      const statuses = yield* Effect.forEach(
        [
          app.put(`/api/live/${share.id}`, {}, stranger.token),
          app.put(`/api/live/${share.id}/position`, position(), stranger.token),
          app.delete(`/api/live/${share.id}`, stranger.token),
          app.put(`/api/live/${share.id}/position`, position()),
          app.get(`/live/${share.id}/position`),
          app.get('/live/not-a-token/position'),
        ],
        Effect.map((response) => response.status)
      )

      expect(statuses).toEqual([404, 404, 404, 401, 404, 404])
      expect((yield* app.get(`${share.page}/position`)).body).toEqual({
        name: 'Rider',
        position: null,
      })
    })
  )
})
