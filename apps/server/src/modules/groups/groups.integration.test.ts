import { describe, expect } from 'bun:test'
import { RideGroup } from '@rodada/contracts'
import { Effect, Schema } from 'effect'
import { makeTestApp, type TestApp } from '../../../testkit/app.ts'
import { onDatabase, testDatabase } from '../../../testkit/database.ts'
import { testEffect } from '../../../testkit/effect.ts'
import { signUp } from '../../../testkit/fixtures.ts'

const databaseUrl = testDatabase()

const decodeGroup = Schema.decodeUnknownSync(RideGroup)

const HOUR = 3_600_000

const input = { name: 'Domingo a La Calera', meetingPoint: null }

const createGroup = Effect.fn(function* (
  app: TestApp,
  token: string,
  id: string = crypto.randomUUID()
) {
  return decodeGroup((yield* app.put(`/api/groups/${id}`, input, token)).body)
})

const joinGroup = Effect.fn(function* (
  app: TestApp,
  token: string,
  code: string
) {
  return decodeGroup(
    (yield* app.post('/api/groups/join', { code }, token)).body
  )
})

const riding = (sentAt = Date.now(), lat = 4.65) => ({
  sentAt,
  position: { lat, lon: -74.05, at: sentAt - 5000, stoppedS: 40 },
})

const hidden = (sentAt = Date.now()) => ({ sentAt, position: null })

const syncGroup = Effect.fn(function* (
  app: TestApp,
  token: string,
  id: string,
  body: object = hidden()
) {
  return decodeGroup(
    (yield* app.post(`/api/groups/${id}/sync`, body, token)).body
  )
})

const twoRiders = Effect.fn(function* (app: TestApp) {
  const ana = yield* signUp(app)
  const luis = yield* signUp(app)
  const group = yield* createGroup(app, ana.token)
  const joined = yield* joinGroup(app, luis.token, group.code)
  return { ana, luis, group, anaId: group.me, luisId: joined.me }
})

const execute = (statement: Parameters<typeof onDatabase>[1]) =>
  Effect.promise(() => onDatabase(databaseUrl, statement))

const statusOf = Effect.map((response: { status: number }) => response.status)

describe('group rides', () => {
  testEffect('riders join with the code and see each other', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const { ana, luis, group, anaId, luisId } = yield* twoRiders(app)

      yield* syncGroup(app, ana.token, group.id, riding())
      const seen = yield* syncGroup(app, luis.token, group.id)

      expect(group.code).toMatch(/^[A-HJKMNP-Z2-9]{8}$/)
      expect(new URL(group.url).pathname).toBe(`/g/${group.code}`)
      expect(Math.abs(group.expiresAt - Date.now() - 12 * HOUR)).toBeLessThan(
        60_000
      )
      expect(seen.me).toBe(luisId)
      expect(seen.members).toEqual([
        {
          id: anaId,
          name: 'Rider',
          organizer: true,
          position: {
            lat: 4.65,
            lon: -74.05,
            ageS: expect.any(Number),
            stoppedS: 40,
          },
        },
        { id: luisId, name: 'Rider', organizer: false, position: null },
      ])
      expect(seen.members[0]?.position?.ageS).toBeGreaterThanOrEqual(5)
      expect(seen.members[0]?.position?.ageS).toBeLessThan(60)
    })
  )

  testEffect('creating and joining again changes nothing', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const { ana, luis, group } = yield* twoRiders(app)

      const again = yield* createGroup(app, ana.token, group.id)
      const typed = `${group.code.slice(0, 4)}-${group.code.slice(4)}`
      const rejoined = yield* joinGroup(app, luis.token, typed.toLowerCase())

      expect(again.code).toBe(group.code)
      expect(again.expiresAt).toBe(group.expiresAt)
      expect(rejoined.members).toEqual(again.members)
      expect(rejoined.members).toHaveLength(2)
    })
  )

  testEffect('keeps the meeting point, which only the organizer changes', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const { ana, luis, group } = yield* twoRiders(app)
      const meetingPoint = {
        name: 'Bomba de la 80',
        position: { lat: 4.7, lon: -74.1 },
      }
      const body = { name: 'Domingo', meetingPoint }

      const denied = yield* app.put(`/api/groups/${group.id}`, body, luis.token)
      yield* app.put(`/api/groups/${group.id}`, body, ana.token)

      expect(denied.status).toBe(403)
      const seen = yield* syncGroup(app, luis.token, group.id)
      expect(seen).toMatchObject(body)
    })
  )

  testEffect('nobody outside the group reads or changes anything', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const { ana, group, anaId } = yield* twoRiders(app)
      const stranger = yield* signUp(app)
      yield* syncGroup(app, ana.token, group.id, riding())
      const path = `/api/groups/${group.id}`

      const statuses = yield* Effect.forEach(
        [
          app.post(`${path}/sync`, riding(), stranger.token),
          app.put(path, input, stranger.token),
          app.delete(`${path}/members/${anaId}`, stranger.token),
          app.delete(path, stranger.token),
          app.post(`${path}/sync`, riding()),
          app.post(
            `/api/groups/${crypto.randomUUID()}/sync`,
            hidden(),
            stranger.token
          ),
        ],
        statusOf
      )

      expect(statuses).toEqual([404, 404, 404, 404, 401, 404])
      const group2 = yield* syncGroup(app, ana.token, group.id, riding())
      expect(group2.members).toHaveLength(2)
    })
  )

  testEffect('stopping erases my position and a late one stays out', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const { ana, luis, group } = yield* twoRiders(app)
      const now = Date.now()
      const latOfAna = Effect.map(
        syncGroup(app, luis.token, group.id),
        (seen) => seen.members[0]?.position?.lat ?? null
      )

      yield* syncGroup(app, ana.token, group.id, riding(now, 5))
      yield* syncGroup(app, ana.token, group.id, riding(now - 30_000, 1))
      const afterLate = yield* latOfAna
      yield* syncGroup(app, ana.token, group.id, hidden(now + 1000))
      yield* syncGroup(app, ana.token, group.id, riding(now + 500, 2))
      const afterStop = yield* latOfAna

      expect(afterLate).toBe(5)
      expect(afterStop).toBeNull()
    })
  )

  testEffect('an old position arrives with its real age', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const { ana, luis, group } = yield* twoRiders(app)
      const wrongClock = Date.now() + 5 * HOUR

      yield* syncGroup(app, ana.token, group.id, {
        sentAt: wrongClock,
        position: { lat: 4, lon: -74, at: wrongClock - 600_000, stoppedS: 0 },
      })

      const seen = yield* syncGroup(app, luis.token, group.id)
      const age = seen.members[0]?.position?.ageS ?? 0
      expect(age).toBeGreaterThanOrEqual(600)
      expect(age).toBeLessThan(660)
    })
  )

  testEffect('someone removed is out for good', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const { ana, luis, group, anaId, luisId } = yield* twoRiders(app)
      const members = `/api/groups/${group.id}/members`
      yield* syncGroup(app, luis.token, group.id, riding())

      const statuses = yield* Effect.forEach(
        [
          app.delete(`${members}/${anaId}`, luis.token),
          app.delete(`${members}/${luisId}`, ana.token),
          app.delete(`${members}/${luisId}`, ana.token),
          app.post(`/api/groups/${group.id}/sync`, riding(), luis.token),
          app.post('/api/groups/join', { code: group.code }, luis.token),
        ],
        statusOf
      )

      expect(statuses).toEqual([403, 204, 404, 404, 404])
      const left = yield* syncGroup(app, ana.token, group.id)
      expect(left.members.map((member) => member.id)).toEqual([anaId])
    })
  )

  testEffect('anyone can leave and come back; the next one organizes', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const { ana, luis, group, anaId, luisId } = yield* twoRiders(app)
      const mine = `/api/groups/${group.id}/members/${anaId}`

      const left = yield* app.delete(mine, ana.token)
      const again = yield* app.delete(mine, ana.token)
      const back = yield* joinGroup(app, ana.token, group.code)

      expect([left.status, again.status]).toEqual([204, 404])
      expect(
        back.members.map((member) => [member.id, member.organizer])
      ).toEqual([
        [luisId, true],
        [back.me, false],
      ])
      const ended = yield* app.delete(`/api/groups/${group.id}`, luis.token)
      expect(ended.status).toBe(204)
    })
  )

  testEffect('the group disappears when the last rider leaves', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const ana = yield* signUp(app)
      const group = yield* createGroup(app, ana.token)
      yield* app.delete(
        `/api/groups/${group.id}/members/${group.me}`,
        ana.token
      )

      const back = yield* app.post(
        '/api/groups/join',
        { code: group.code },
        ana.token
      )

      expect(back.status).toBe(404)
    })
  )

  testEffect('only the organizer ends the group, for everyone', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const { ana, luis, group } = yield* twoRiders(app)
      const path = `/api/groups/${group.id}`

      const statuses = yield* Effect.forEach(
        [
          app.delete(path, luis.token),
          app.delete(path, ana.token),
          app.delete(path, ana.token),
          app.post(`${path}/sync`, riding(), luis.token),
          app.post('/api/groups/join', { code: group.code }, luis.token),
        ],
        statusOf
      )

      expect(statuses).toEqual([403, 204, 404, 404, 404])
    })
  )

  testEffect('an expired group shows nothing and lets nobody in', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const { ana, luis, group, luisId } = yield* twoRiders(app)
      yield* syncGroup(app, ana.token, group.id, riding())
      yield* execute(
        (sql) =>
          sql`UPDATE ride_groups SET expires_at = now() WHERE id = ${group.id}`
      )

      const path = `/api/groups/${group.id}`
      const statuses = yield* Effect.forEach(
        [
          app.post(`${path}/sync`, hidden(), luis.token),
          app.post('/api/groups/join', { code: group.code }, luis.token),
          app.put(path, input, ana.token),
          app.delete(`${path}/members/${luisId}`, luis.token),
        ],
        statusOf
      )

      expect(statuses).toEqual([404, 404, 404, 404])
    })
  )

  testEffect('a rider is in one group at a time', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const { ana, luis, group } = yield* twoRiders(app)
      yield* syncGroup(app, luis.token, group.id, riding())

      yield* createGroup(app, luis.token)

      const left = yield* syncGroup(app, ana.token, group.id)
      expect(left.members).toHaveLength(1)
    })
  )

  testEffect('a full group takes nobody else', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const { ana, group } = yield* twoRiders(app)
      const late = yield* signUp(app)
      yield* execute(
        (sql) =>
          sql`
          WITH riders AS (
            INSERT INTO "user" (id, name, email, "emailVerified")
            SELECT 'full-' || n, 'Rider', 'full-' || n || '@rodada.test', false
            FROM generate_series(1, 28) n RETURNING id
          )
          INSERT INTO ride_group_members (group_id, user_id)
          SELECT ${group.id}::uuid, id FROM riders
        `
      )

      const denied = yield* app.post(
        '/api/groups/join',
        { code: group.code },
        late.token
      )

      expect(denied.status).toBe(409)
      const full = yield* syncGroup(app, ana.token, group.id)
      expect(full.members).toHaveLength(30)
    })
  )

  testEffect('guessing codes runs out of attempts, even the right one', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const ana = yield* signUp(app)
      const guesser = yield* signUp(app)
      const group = yield* createGroup(app, ana.token)

      const wrong = yield* Effect.forEach(
        Array.from({ length: 10 }, () => 'AAAA-AAAA'),
        (code) =>
          statusOf(app.post('/api/groups/join', { code }, guesser.token))
      )
      const right = yield* app.post(
        '/api/groups/join',
        { code: group.code },
        guesser.token
      )

      expect(new Set(wrong)).toEqual(new Set([404]))
      expect(right.status).toBe(429)
      expect(right.body).toEqual({ _tag: 'TooManyCodeAttempts' })
    })
  )

  testEffect('new accounts do not reset the attempts of an address', () =>
    Effect.gen(function* () {
      const peerAddress = '203.0.113.7'
      const app = yield* makeTestApp({ databaseUrl, peerAddress })
      const first = yield* signUp(app)
      const second = yield* signUp(app)
      const group = yield* createGroup(app, first.token)
      yield* app.post('/api/groups/join', { code: 'nope' }, first.token)
      yield* execute(
        (sql) =>
          sql`UPDATE ride_group_attempts SET count = 100 WHERE key = ${`ip:${peerAddress}`}`
      )

      const blocked = yield* app.post(
        '/api/groups/join',
        { code: group.code },
        second.token
      )
      yield* execute(
        (sql) =>
          sql`UPDATE ride_group_attempts SET resets_at = now() WHERE key = ${`ip:${peerAddress}`}`
      )
      const later = yield* app.post(
        '/api/groups/join',
        { code: group.code },
        second.token
      )

      expect([blocked.status, later.status]).toEqual([429, 200])
    })
  )

  testEffect('the invitation page is the same for any code', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const ana = yield* signUp(app)
      const group = yield* createGroup(app, ana.token)

      const real = yield* app.fetch(`/g/${group.code}`)
      const fake = yield* app.fetch('/g/AAAAAAAA')

      expect(real.headers.get('content-type')).toContain('text/html')
      expect(yield* Effect.promise(() => real.text())).toBe(
        yield* Effect.promise(() => fake.text())
      )
    })
  )
})
