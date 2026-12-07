import { Api, CurrentUser } from '@rodada/contracts'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { Rides } from './service.ts'

export const RidesHandlers = HttpApiBuilder.group(Api, 'rides', (handlers) =>
  Effect.gen(function* () {
    const rides = yield* Rides
    return handlers
      .handle('list', ({ query }) =>
        CurrentUser.use((current) => rides.list(current.userId, query))
      )
      .handle('totals', ({ query }) =>
        CurrentUser.use((current) => rides.totals(current.userId, query))
      )
      .handle('get', ({ params }) =>
        CurrentUser.use((current) => rides.get(current.userId, params.id))
      )
      .handle('upsert', ({ params, payload }) =>
        CurrentUser.use((current) =>
          rides.upsert(current.userId, params.id, payload)
        )
      )
      .handle('remove', ({ params }) =>
        CurrentUser.use((current) => rides.remove(current.userId, params.id))
      )
  })
)
