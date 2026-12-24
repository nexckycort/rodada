import type { Place, PlaceQuery } from '@rodada/contracts'
import { Context, Effect, Layer, Option, Schema } from 'effect'
import { HttpClientRequest, HttpClientResponse } from 'effect/http'
import { env } from '../../config/env.ts'
import { EngineDown } from './engine.ts'
import { RoutingHttp } from './routing-http.ts'

const ASKED = 20
const ANSWERED = 8
const TOWNS_FIRST = 3
const TOWNS = ['place:city', 'place:town', 'place:village']

const optional = Schema.optionalKey(Schema.String)

const Feature = Schema.Struct({
  properties: Schema.Struct({
    osm_type: Schema.String,
    osm_id: Schema.Finite,
    osm_key: Schema.String,
    name: optional,
    street: optional,
    city: optional,
    county: optional,
    state: optional,
  }),
  geometry: Schema.Struct({
    coordinates: Schema.Tuple([Schema.Finite, Schema.Finite]),
  }),
})
type Feature = typeof Feature.Type

const Answer = Schema.Struct({ features: Schema.Array(Feature) })

export class PlaceSearch extends Context.Service<
  PlaceSearch,
  {
    readonly search: (
      query: PlaceQuery
    ) => Effect.Effect<readonly Place[], EngineDown>
  }
>()('@rodada/server/modules/routing/PlaceSearch') {
  static readonly layerPhoton = Layer.effect(
    PlaceSearch,
    Effect.gen(function* () {
      const http = yield* RoutingHttp
      const url = yield* env.photonUrl

      const ask = Effect.fn('Photon.ask')(
        function* (query: PlaceQuery, tags: readonly string[]) {
          if (Option.isNone(url)) {
            return yield* new EngineDown({
              operation: 'search',
              cause: 'PHOTON_URL is not set',
            })
          }
          const response = yield* HttpClientRequest.get(
            `${url.value}/api`
          ).pipe(
            HttpClientRequest.setUrlParams({
              q: query.q,
              lang: query.language,
              limit: ASKED,
              osm_tag: tags,
              ...(query.lat !== undefined &&
                query.lon !== undefined && {
                  lat: query.lat,
                  lon: query.lon,
                }),
            }),
            http.execute
          )
          if (response.status !== 200) {
            return yield* new EngineDown({
              operation: 'search',
              cause: `answered ${response.status}`,
            })
          }
          const answer =
            yield* HttpClientResponse.schemaBodyJson(Answer)(response)
          return answer.features
        },
        Effect.catchTags({
          HttpClientError: (error) =>
            Effect.fail(
              new EngineDown({
                operation: 'search',
                cause: error.reason._tag,
              })
            ),
          SchemaError: () =>
            Effect.fail(
              new EngineDown({
                operation: 'search',
                cause: 'unexpected answer',
              })
            ),
        }),
        Effect.timeoutOrElse({
          duration: '6 seconds',
          orElse: () =>
            Effect.fail(
              new EngineDown({ operation: 'search', cause: 'timeout' })
            ),
        })
      )

      return PlaceSearch.of({
        search: Effect.fn('Photon.search')(function* (query) {
          const [towns, nearby] = yield* Effect.all(
            [ask(query, TOWNS), ask(query, [])],
            { concurrency: 'unbounded' }
          )
          return toPlaces([...namedLike(query.q, towns), ...nearby])
        }),
      })
    })
  )
}

const namedLike = (typed: string, towns: readonly Feature[]) =>
  towns
    .filter((town) =>
      plain(town.properties.name ?? '').startsWith(plain(typed))
    )
    .slice(0, TOWNS_FIRST)

const plain = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase()

const toPlaces = (features: readonly Feature[]): readonly Place[] => {
  const places = features.flatMap((feature) => {
    const { properties, geometry } = feature
    if (properties.name === undefined) return []
    const name = properties.name
    return [
      {
        boundary: properties.osm_key === 'boundary',
        place: {
          id: `${properties.osm_type}${properties.osm_id}`,
          name,
          area:
            [
              properties.street,
              properties.city ?? properties.county,
              properties.state,
            ]
              .filter((part) => part !== undefined && part !== name)
              .join(', ') || null,
          lat: geometry.coordinates[1],
          lon: geometry.coordinates[0],
        },
      },
    ]
  })
  const towns = new Set(
    places.filter(({ boundary }) => !boundary).map(({ place }) => place.name)
  )
  return places
    .filter(({ boundary, place }) => !boundary || !towns.has(place.name))
    .map(({ place }) => place)
    .filter(
      (place, index, all) =>
        all.findIndex(
          (other) => other.name === place.name && other.area === place.area
        ) === index
    )
    .slice(0, ANSWERED)
}
