import { Api, CurrentUser, Uuid } from '@rodada/contracts'
import { Effect, Schema } from 'effect'
import { HttpRouter, HttpServerResponse } from 'effect/http'
import { HttpApiBuilder } from 'effect/http-api'
import { LIVE_PAGE, LIVE_PAGE_HEADERS } from './page.ts'
import { Live } from './service.ts'

export const LiveHandlers = HttpApiBuilder.group(Api, 'live', (handlers) =>
  Effect.gen(function* () {
    const live = yield* Live
    return handlers
      .handle('start', ({ params }) =>
        CurrentUser.use((current) => live.start(current.userId, params.id))
      )
      .handle('move', ({ params, payload }) =>
        CurrentUser.use((current) =>
          live.move(current.userId, params.id, payload)
        )
      )
      .handle('stop', ({ params }) =>
        CurrentUser.use((current) => live.stop(current.userId, params.id))
      )
  })
)

const decodeParams = HttpRouter.schemaPathParams(Schema.Struct({ token: Uuid }))

const answer = (status: number, body: object) =>
  HttpServerResponse.jsonUnsafe(body, {
    status,
    headers: { 'cache-control': 'no-store' },
  })

export const LiveRoutes = HttpRouter.use((router) =>
  Effect.gen(function* () {
    const live = yield* Live
    yield* router.add(
      'GET',
      '/live/:token',
      Effect.succeed(
        HttpServerResponse.html(LIVE_PAGE).pipe(
          HttpServerResponse.setHeaders(LIVE_PAGE_HEADERS)
        )
      )
    )
    yield* router.add(
      'GET',
      '/live/:token/position',
      decodeParams.pipe(
        Effect.flatMap((params) => live.watch(params.token)),
        Effect.map((rider) => answer(200, rider)),
        Effect.catchTags({
          SchemaError: () => Effect.succeed(answer(404, {})),
          LiveShareNotFound: () => Effect.succeed(answer(404, {})),
          InternalError: (error) =>
            Effect.succeed(answer(500, { traceId: error.traceId })),
        })
      )
    )
  })
)
