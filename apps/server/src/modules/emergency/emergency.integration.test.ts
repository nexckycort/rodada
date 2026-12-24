import { describe, expect } from 'bun:test'
import { Effect } from 'effect'
import { makeTestApp } from '../../../testkit/app.ts'
import { onDatabase, testDatabase } from '../../../testkit/database.ts'
import { testEffect } from '../../../testkit/effect.ts'
import { signUp } from '../../../testkit/fixtures.ts'
import { mailbox } from '../../../testkit/mailbox.ts'

const databaseUrl = testDatabase()

const HOUR = 3_600_000

const someone = () => `contacto-${crypto.randomUUID()}@rodada.test`

const alert = (emails: readonly string[], changes: object = {}) => ({
  emails,
  language: 'es',
  happenedAt: Date.now() - 120_000,
  position: { lat: 4.65, lon: -74.05, at: Date.now() - 180_000 },
  ...changes,
})

const path = (id: string = crypto.randomUUID()) => `/api/emergency/${id}`

const setup = Effect.fn(function* (rejects: string[] = []) {
  const mail = mailbox({ rejects })
  const app = yield* makeTestApp({ databaseUrl, mailer: mail.layer })
  return { app, mail, rider: yield* signUp(app) }
})

describe('emergency alert', () => {
  testEffect('writes to each contact with the last location', () =>
    Effect.gen(function* () {
      const { app, mail, rider } = yield* setup()
      const emails = [someone(), someone()]

      const response = yield* app.put(path(), alert(emails), rider.token)

      expect(response.status).toBe(200)
      expect(response.body).toEqual({ sent: 2, limited: 0, failed: 0 })
      expect(mail.mails.map((letter) => letter.to).sort()).toEqual(
        emails.sort()
      )
      const letter = mail.mails[0]
      expect(letter?.subject).toBe('Rider puede haber tenido una caída')
      expect(letter?.text).toContain('hace 2 min')
      expect(letter?.text).toContain('Puede ser una falsa alarma')
      expect(letter?.text).toContain('?q=4.650000,-74.050000')
    })
  )

  testEffect('says so when there is no location, in the chosen language', () =>
    Effect.gen(function* () {
      const { app, mail, rider } = yield* setup()

      yield* app.put(
        path(),
        alert([someone()], { language: 'en', position: null }),
        rider.token
      )

      expect(mail.mails[0]?.subject).toBe('Rider may have crashed')
      expect(mail.mails[0]?.text).toContain('The phone had no location')
    })
  )

  testEffect('a retry never writes twice to the same person', () =>
    Effect.gen(function* () {
      const { app, mail, rider } = yield* setup()
      const url = path()
      const contact = someone()

      yield* app.put(url, alert([contact]), rider.token)
      const again = yield* app.put(
        url,
        alert([contact, contact.toUpperCase()]),
        rider.token
      )

      expect(again.body).toEqual({ sent: 1, limited: 0, failed: 0 })
      expect(mail.mails).toHaveLength(1)
    })
  )

  testEffect('a retry reaches whoever failed the first time', () =>
    Effect.gen(function* () {
      const broken = someone()
      const { app, mail, rider } = yield* setup([broken])
      const url = path()
      const body = alert([someone(), broken])

      const first = yield* app.put(url, body, rider.token)
      mail.rejects.clear()
      const second = yield* app.put(url, body, rider.token)

      expect(first.body).toEqual({ sent: 1, limited: 0, failed: 1 })
      expect(second.body).toEqual({ sent: 2, limited: 0, failed: 0 })
      expect(mail.mails).toHaveLength(2)
    })
  )

  testEffect('answers 503 when no mail went out, so the app retries', () =>
    Effect.gen(function* () {
      const contact = someone()
      const { app, rider } = yield* setup([contact])

      const response = yield* app.put(path(), alert([contact]), rider.token)

      expect(response.status).toBe(503)
    })
  )

  testEffect('a name cannot carry a link', () =>
    Effect.gen(function* () {
      const { app, mail, rider } = yield* setup()
      yield* Effect.promise(() =>
        onDatabase(
          databaseUrl,
          (sql) =>
            sql`UPDATE "user" SET name = ${'Gana en https://evil.example/x\nya'} WHERE id = ${rider.user.id}`
        )
      )

      yield* app.put(path(), alert([someone()]), rider.token)

      expect(mail.mails[0]?.text).not.toContain('evil.example')
      expect(mail.mails[0]?.subject).toBe(
        'Gana en https evil example x ya puede haber tenido una caída'
      )
    })
  )
})

describe('limits', () => {
  testEffect('five alerts a day per rider', () =>
    Effect.gen(function* () {
      const { app, rider } = yield* setup()
      const statuses = yield* Effect.forEach([1, 2, 3, 4, 5, 6], () =>
        app
          .put(path(), alert([someone()]), rider.token)
          .pipe(Effect.map((response) => response.status))
      )

      expect(statuses).toEqual([200, 200, 200, 200, 200, 429])
    })
  )

  testEffect('five a day per recipient, whoever sends them', () =>
    Effect.gen(function* () {
      const { app, mail, rider } = yield* setup()
      const target = someone()
      yield* Effect.forEach([1, 2, 3, 4, 5], () =>
        app.put(path(), alert([target]), rider.token)
      )
      const other = yield* signUp(app)

      const receipt = yield* app.put(path(), alert([target]), other.token)

      expect(receipt.body).toEqual({ sent: 0, limited: 1, failed: 0 })
      expect(mail.mails).toHaveLength(5)
    })
  )

  testEffect('rejects old alerts, too many people and bad addresses', () =>
    Effect.gen(function* () {
      const { app, mail, rider } = yield* setup()
      const bodies = [
        alert([someone()], { happenedAt: Date.now() - 7 * HOUR }),
        alert([1, 2, 3, 4, 5, 6].map(someone)),
        alert([]),
        alert(['a@b.co, otra@b.co']),
      ]

      const statuses = yield* Effect.forEach(bodies, (body) =>
        app
          .put(path(), body, rider.token)
          .pipe(Effect.map((response) => response.status))
      )

      expect(statuses).toEqual([422, 400, 400, 400])
      expect(mail.mails).toEqual([])
    })
  )

  testEffect('the server keeps no address and no location', () =>
    Effect.gen(function* () {
      const { app, rider } = yield* setup()
      const contact = someone()
      const id = crypto.randomUUID()
      yield* app.put(path(id), alert([contact]), rider.token)

      const rows = yield* Effect.promise(() =>
        onDatabase(
          databaseUrl,
          (sql) =>
            sql<
              Record<string, unknown>
            >`SELECT * FROM emergency_alerts a JOIN emergency_mails m ON m.alert_id = a.id WHERE a.id = ${id}`
        )
      )

      expect(Object.keys(rows[0] ?? {}).sort()).toEqual([
        'alert_id',
        'created_at',
        'id',
        'kind',
        'recipient_hash',
        'sent_at',
        'user_id',
      ])
      expect(rows[0]?.recipient_hash).not.toContain(contact)
    })
  )
})

describe('all clear', () => {
  testEffect('tells only the people who got the alert, once', () =>
    Effect.gen(function* () {
      const { app, mail, rider } = yield* setup()
      const url = path()
      const contact = someone()
      yield* app.put(url, alert([contact]), rider.token)

      const clear = { emails: [contact, someone()], language: 'es' }
      const first = yield* app.put(`${url}/all-clear`, clear, rider.token)
      yield* app.put(`${url}/all-clear`, clear, rider.token)

      expect(first.body).toEqual({ sent: 1, limited: 1, failed: 0 })
      expect(mail.mails.map((letter) => letter.subject)).toEqual([
        'Rider puede haber tenido una caída',
        'Rider dice que está bien',
      ])
    })
  )
})

testEffect("a rider never touches another rider's alert", () =>
  Effect.gen(function* () {
    const { app, rider } = yield* setup()
    const stranger = yield* signUp(app)
    const url = path()
    const contact = someone()
    yield* app.put(url, alert([contact]), rider.token)
    const clear = { emails: [contact], language: 'es' }

    const statuses = yield* Effect.forEach(
      [
        app.put(url, alert([contact]), stranger.token),
        app.put(`${url}/all-clear`, clear, stranger.token),
        app.put(url, alert([contact])),
        app.put(`${url}/all-clear`, clear),
      ],
      Effect.map((response) => response.status)
    )

    expect(statuses).toEqual([404, 404, 401, 401])
  })
)
