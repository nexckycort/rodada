import { expo } from '@better-auth/expo'
import { Unauthorized } from '@rodada/contracts'
import { betterAuth } from 'better-auth'
import { bearer, emailOTP } from 'better-auth/plugins'
import { Context, Data, Duration, Effect, Layer, Redacted } from 'effect'
import { Pool } from 'pg'
import { env } from '../../config/env.ts'
import { PhotoStore } from '../photos/store.ts'
import { Mailer } from './mailer.ts'

const SESSION_TTL = Duration.days(180)

const CODE_TTL = Duration.minutes(10)

export const APP_SCHEME = 'rodada://'

export class AuthError extends Data.TaggedError('AuthError')<{
  readonly cause: unknown
}> {}

export class Auth extends Context.Service<Auth>()(
  '@rodada/server/modules/auth/Auth',
  {
    make: Effect.gen(function* () {
      const photos = yield* PhotoStore
      const mailer = yield* Mailer
      const pool = yield* Effect.acquireRelease(
        Effect.map(
          env.databaseUrl,
          (url) => new Pool({ connectionString: Redacted.value(url) })
        ),
        (opened) => Effect.promise(() => opened.end())
      )
      const auth = betterAuth({
        database: pool,
        secret: Redacted.value(yield* env.betterAuthSecret),
        baseURL: yield* env.betterAuthUrl,
        basePath: '/api/auth',
        trustedOrigins: [APP_SCHEME, ...(yield* env.webOrigins)],
        emailAndPassword: {
          enabled: true,
          password: {
            hash: (password) => Bun.password.hash(password),
            verify: ({ hash, password }) => Bun.password.verify(password, hash),
          },
        },
        user: {
          deleteUser: {
            enabled: true,
            beforeDelete: async (user) => {
              const stored = await pool.query<{ id: string }>(
                'SELECT id FROM stop_photos WHERE user_id = $1',
                [user.id]
              )
              await Effect.runPromise(
                photos.remove(stored.rows.map((photo) => photo.id))
              )
            },
          },
        },
        session: {
          expiresIn: Duration.toSeconds(SESSION_TTL),
          updateAge: Duration.toSeconds(Duration.days(1)),
        },
        plugins: [
          bearer(),
          expo(),
          emailOTP({
            expiresIn: Duration.toSeconds(CODE_TTL),
            allowedAttempts: 5,
            storeOTP: 'hashed',
            sendVerificationOTP: ({ email, otp }) =>
              Effect.runPromise(mailer.sendCode(email, otp)),
          }),
        ],
      })

      return {
        handler: Effect.fn('Auth.handler')(function* (request: Request) {
          return yield* Effect.promise(() => auth.handler(request))
        }),

        authenticate: Effect.fn('Auth.authenticate')(function* (
          headers: Headers
        ) {
          const found = yield* Effect.tryPromise({
            try: () => auth.api.getSession({ headers }),
            catch: (cause) => new AuthError({ cause }),
          })
          if (found === null) return yield* new Unauthorized()
          return {
            userId: found.user.id,
            sessionId: found.session.id,
            user: {
              id: found.user.id,
              email: found.user.email,
              name: found.user.name,
              image: found.user.image ?? null,
              emailVerified: found.user.emailVerified,
              createdAt: found.user.createdAt.getTime(),
            },
          }
        }),
      }
    }),
  }
) {
  static readonly layer = Layer.effect(Auth, Auth.make)
}
