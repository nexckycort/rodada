import { Api, CurrentUser } from '@rodada/contracts'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { Routing } from './service.ts'

export const RoutingHandlers = HttpApiBuilder.group(
  Api,
  'routing',
  (handlers) =>
    Effect.gen(function* () {
      const routing = yield* Routing
      return handlers
        .handle('plan', ({ payload }) =>
          CurrentUser.use((current) => routing.plan(current.userId, payload))
        )
        .handle('places', ({ query }) =>
          CurrentUser.use((current) => routing.places(current.userId, query))
        )
    })
)
