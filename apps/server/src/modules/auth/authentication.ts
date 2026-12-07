import { Authentication, CurrentUser, InternalError } from '@rodada/contracts'
import { Cause, Effect, Layer, Redacted } from 'effect'
import { ErrorCapture } from '../../infrastructure/http/errors.ts'
import { Auth } from './service.ts'

export const AuthenticationLive = Layer.effect(
  Authentication,
  Effect.gen(function* () {
    const auth = yield* Auth
    const errors = yield* ErrorCapture
    return Authentication.of({
      bearer: (effect, { credential }) =>
        Effect.provideServiceEffect(
          effect,
          CurrentUser,
          auth
            .authenticate(
              new Headers({
                authorization: `Bearer ${Redacted.value(credential)}`,
              })
            )
            .pipe(
              Effect.catchTag('AuthError', (error) =>
                Effect.flatMap(errors.capture(Cause.fail(error)), (traceId) =>
                  Effect.fail(new InternalError({ traceId }))
                )
              )
            )
        ),
    })
  })
)
