import { BunHttpServer, BunRuntime } from '@effect/platform-bun'
import { Effect, Layer } from 'effect'
import { HttpRouter } from 'effect/http'
import { AppRoutes } from './app.ts'
import { env } from './config/env.ts'
import { ObservabilityLive } from './infrastructure/observability/otlp.ts'

const ServerLive = Layer.unwrap(
  Effect.gen(function* () {
    const isDev = yield* env.isDev
    return HttpRouter.serve(AppRoutes, { disableLogger: !isDev })
  })
).pipe(
  Layer.provide(ObservabilityLive),
  Layer.provide(
    BunHttpServer.layerConfig({
      hostname: env.host,
      port: env.port,
    })
  )
)

BunRuntime.runMain(Layer.launch(ServerLive))
