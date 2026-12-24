import { Context, Effect, Layer } from 'effect'
import { FetchHttpClient, HttpClient, HttpClientRequest } from 'effect/http'

export class RoutingHttp extends Context.Service<RoutingHttp>()(
  '@rodada/server/modules/routing/RoutingHttp',
  {
    make: Effect.map(
      HttpClient.HttpClient,
      HttpClient.mapRequest(HttpClientRequest.acceptJson)
    ),
  }
) {
  static readonly layer = Layer.effect(RoutingHttp, RoutingHttp.make).pipe(
    Layer.provide(FetchHttpClient.layer)
  )
}
