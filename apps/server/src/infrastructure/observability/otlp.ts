import { Config, Effect, Layer, Option } from 'effect'
import { FetchHttpClient } from 'effect/http'
import { Otlp } from 'effect/observability'

export const ObservabilityLive = Layer.unwrap(
  Effect.gen(function* () {
    const endpoint = yield* Config.option(
      Config.String('OTEL_EXPORTER_OTLP_ENDPOINT')
    )
    if (Option.isNone(endpoint)) return Layer.empty
    const serviceVersion = yield* Config.String('npm_package_version').pipe(
      Config.withDefault('dev')
    )
    return Otlp.layerJson({
      baseUrl: endpoint.value,
      resource: { serviceName: 'rodada-server', serviceVersion },
      loggerMergeWithExisting: true,
    }).pipe(Layer.provide(FetchHttpClient.layer))
  })
)
