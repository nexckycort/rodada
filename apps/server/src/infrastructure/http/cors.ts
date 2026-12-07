import { Effect, Layer } from 'effect'
import { HttpRouter } from 'effect/http'
import { env } from '../../config/env.ts'

export const CorsMiddleware = Layer.unwrap(
  Effect.gen(function* () {
    const allowedOrigins = yield* env.webOrigins
    if (allowedOrigins.length === 0) return Layer.empty
    return HttpRouter.cors({ allowedOrigins, credentials: true })
  })
)
