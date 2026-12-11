import { Api, CurrentUser } from '@rodada/contracts'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { Maintenance } from './service.ts'

export const MaintenanceHandlers = HttpApiBuilder.group(
  Api,
  'maintenance',
  (handlers) =>
    Effect.gen(function* () {
      const maintenance = yield* Maintenance
      return handlers
        .handle('upsert', ({ params, payload }) =>
          CurrentUser.use((current) =>
            maintenance.upsert(
              current.userId,
              params.bikeId,
              params.id,
              payload
            )
          )
        )
        .handle('list', ({ params, query }) =>
          CurrentUser.use((current) =>
            maintenance.list(current.userId, params.bikeId, query)
          )
        )
        .handle('remove', ({ params }) =>
          CurrentUser.use((current) =>
            maintenance.remove(current.userId, params.bikeId, params.id)
          )
        )
    })
)
