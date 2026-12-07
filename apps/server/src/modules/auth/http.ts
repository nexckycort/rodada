import { Api, CurrentUser } from '@rodada/contracts'
import { Effect } from 'effect'
import { HttpRouter, HttpServerRequest, HttpServerResponse } from 'effect/http'
import { HttpApiBuilder } from 'effect/http-api'
import { Auth } from './service.ts'

export const AuthHandlers = HttpApiBuilder.group(Api, 'auth', (handlers) =>
  handlers.handle('me', () =>
    CurrentUser.use((current) => Effect.succeed(current.user))
  )
)

export const BetterAuthRoutes = HttpRouter.use((router) =>
  Effect.gen(function* () {
    const auth = yield* Auth
    yield* router.add(
      '*',
      '/api/auth/*',
      Effect.gen(function* () {
        const request = yield* HttpServerRequest.HttpServerRequest
        const response = yield* auth.handler(
          yield* HttpServerRequest.toWeb(request)
        )
        return HttpServerResponse.fromWeb(response)
      })
    )
  })
)
