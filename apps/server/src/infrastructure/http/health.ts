import { Effect } from 'effect'
import { HttpRouter, HttpServerResponse } from 'effect/http'

export const HealthRoutes = HttpRouter.use((router) =>
  router.add(
    'GET',
    '/health',
    Effect.succeed(HttpServerResponse.jsonUnsafe({ status: 'ok' }))
  )
)
