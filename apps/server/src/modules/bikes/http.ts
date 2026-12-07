import { Api, CurrentUser } from '@rodada/contracts'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { Bikes } from './service.ts'

export const BikesHandlers = HttpApiBuilder.group(Api, 'bikes', (handlers) =>
  Effect.gen(function* () {
    const bikes = yield* Bikes
    return handlers
      .handle('list', () =>
        CurrentUser.use((current) => bikes.list(current.userId))
      )
      .handle('upsert', ({ params, payload }) =>
        CurrentUser.use((current) =>
          bikes.upsert(current.userId, params.id, payload)
        )
      )
      .handle('remove', ({ params }) =>
        CurrentUser.use((current) => bikes.remove(current.userId, params.id))
      )
  })
)
