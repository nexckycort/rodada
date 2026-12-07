import { Context, Effect } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { HttpRouter, HttpServerRequest, HttpServerResponse } from 'effect/http'

export const RequestId = Context.Reference<string>('app/http/RequestId', {
  defaultValue: () => '',
})

export const RequestIdMiddleware = HttpRouter.middleware(
  Effect.gen(function* () {
    const secureRandom = yield* SecureRandom.SecureRandom
    return (effect) =>
      Effect.gen(function* () {
        const request = yield* HttpServerRequest.HttpServerRequest
        const incomingRequestId = request.headers['x-request-id']?.trim()
        const requestId =
          incomingRequestId &&
          /^[A-Za-z0-9._:-]{1,128}$/.test(incomingRequestId)
            ? incomingRequestId
            : yield* secureRandom.uuidV4()

        yield* Effect.annotateCurrentSpan('request.id', requestId)
        return yield* Effect.provideService(
          effect.pipe(
            Effect.annotateLogs('request.id', requestId),
            Effect.map(HttpServerResponse.setHeader('x-request-id', requestId))
          ),
          RequestId,
          requestId
        )
      })
  }),
  { global: true }
)
