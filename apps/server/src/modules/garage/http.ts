import { Api, CurrentUser } from '@rodada/contracts'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { Garage } from './service.ts'

export const GarageHandlers = HttpApiBuilder.group(Api, 'garage', (handlers) =>
  Effect.gen(function* () {
    const garage = yield* Garage
    return handlers
      .handle('list', ({ params, query }) =>
        CurrentUser.use((current) =>
          garage.list(current.userId, params.bikeId, query)
        )
      )
      .handle('upsert', ({ params, payload }) =>
        CurrentUser.use((current) =>
          garage.upsert(current.userId, params.id, payload)
        )
      )
      .handle('remove', ({ params }) =>
        CurrentUser.use((current) => garage.remove(current.userId, params.id))
      )
  })
)
