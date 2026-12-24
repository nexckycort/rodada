import { describe, expect } from 'bun:test'
import { Effect } from 'effect'
import { makeTestApp } from '../../../testkit/app.ts'
import { testDatabase } from '../../../testkit/database.ts'
import { testEffect } from '../../../testkit/effect.ts'
import { PASSWORD, rideInput, signUp } from '../../../testkit/fixtures.ts'
import { createBike } from '../../../testkit/garage.ts'
import { mailbox } from '../../../testkit/mailbox.ts'

const databaseUrl = testDatabase()

const email = () => `ana.${crypto.randomUUID()}@rodada.test`

describe('auth', () => {
  testEffect('signs up, signs in and reads the current user', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const address = email()
      const rider = yield* signUp(app, address)

      const signIn = yield* app.post('/api/auth/sign-in/email', {
        email: address,
        password: PASSWORD,
      })
      const token = signIn.headers.get('set-auth-token') ?? ''
      const me = yield* app.get('/api/me', token)

      expect(signIn.status).toBe(200)
      expect(token).not.toBe(rider.token)
      expect(me.status).toBe(200)
      expect(me.body).toEqual({
        id: rider.user.id,
        email: address,
        name: 'Rider',
        image: null,
        emailVerified: false,
        createdAt: expect.any(Number),
      })
    })
  )

  testEffect('rejects a second account with the same email', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const address = email()
      yield* signUp(app, address)

      const again = yield* app.post('/api/auth/sign-up/email', {
        email: address,
        password: PASSWORD,
        name: 'Otra',
      })

      expect(again.status).toBe(422)
    })
  )

  testEffect('rejects a wrong password', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const address = email()
      yield* signUp(app, address)

      const response = yield* app.post('/api/auth/sign-in/email', {
        email: address,
        password: 'otra-clave-123',
      })

      expect(response.status).toBe(401)
      expect(response.headers.get('set-auth-token')).toBeNull()
    })
  )

  testEffect('answers 401 without a valid token', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })

      expect((yield* app.get('/api/me')).status).toBe(401)
      expect((yield* app.get('/api/me', 'not-a-token')).status).toBe(401)
    })
  )

  testEffect('signing out revokes the token', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const rider = yield* signUp(app)

      const signOut = yield* app.post('/api/auth/sign-out', {}, rider.token)

      expect(signOut.status).toBe(200)
      expect((yield* app.get('/api/me', rider.token)).status).toBe(401)
    })
  )

  testEffect('changes a forgotten password with the emailed code', () =>
    Effect.gen(function* () {
      const mail = mailbox()
      const app = yield* makeTestApp({ databaseUrl, mailer: mail.layer })
      const address = email()
      yield* signUp(app, address)

      yield* app.post('/api/auth/email-otp/request-password-reset', {
        email: address,
      })
      const reset = yield* app.post('/api/auth/email-otp/reset-password', {
        email: address,
        otp: mail.sent[0]?.code ?? '',
        password: 'otra-clave-456',
      })
      const signIn = yield* app.post('/api/auth/sign-in/email', {
        email: address,
        password: 'otra-clave-456',
      })

      expect(mail.sent).toEqual([{ email: address, code: expect.any(String) }])
      expect(reset.status).toBe(200)
      expect(signIn.status).toBe(200)
    })
  )

  testEffect('deletes the account with everything it saved', () =>
    Effect.gen(function* () {
      const app = yield* makeTestApp({ databaseUrl })
      const address = email()
      const { token } = yield* signUp(app, address)
      const bikeId = yield* createBike(app, token)
      yield* app.put(
        `/api/rides/${crypto.randomUUID()}`,
        rideInput({ bikeId }),
        token
      )

      const wrong = yield* app.post(
        '/api/auth/delete-user',
        { password: 'no-es-esta' },
        token
      )
      const deleted = yield* app.post(
        '/api/auth/delete-user',
        { password: PASSWORD },
        token
      )
      const back = yield* signUp(app, address)

      expect(wrong.status).toBe(400)
      expect(deleted.status).toBe(200)
      expect((yield* app.get('/api/me', token)).status).toBe(401)
      expect((yield* app.get('/api/bikes', back.token)).body).toEqual({
        data: [],
      })
    })
  )
})
