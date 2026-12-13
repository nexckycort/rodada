import { Effect, Option } from 'effect'
import {
  HttpClient,
  HttpClientRequest,
  HttpMiddleware,
  HttpRouter,
  HttpServerRequest,
} from 'effect/http'
import { IpNetwork } from 'effect/net'
import { env } from '../../config/env.ts'

export const ClientIpMiddleware = HttpRouter.middleware(
  Effect.gen(function* () {
    const trustedProxies = yield* Effect.forEach(
      yield* env.trustedProxies,
      (network) => Effect.fromResult(IpNetwork.fromString(network))
    )
    const trusted = HttpMiddleware.xForwardedHeaders({ trustedProxies })
    return (effect) => trusted(effect)
  }),
  { global: true }
)

export const forwardClientIp = HttpClient.mapRequestEffect((request) =>
  Effect.serviceOption(HttpServerRequest.HttpServerRequest).pipe(
    Effect.map((incoming) =>
      Option.flatMap(incoming, (server) => server.remoteAddress).pipe(
        Option.match({
          onNone: () => request,
          onSome: (ip) =>
            HttpClientRequest.setHeader(request, 'x-forwarded-for', ip),
        })
      )
    )
  )
)
