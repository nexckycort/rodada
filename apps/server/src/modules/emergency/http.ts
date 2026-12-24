import { Api, CurrentUser } from '@rodada/contracts'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { Emergency } from './service.ts'

export const EmergencyHandlers = HttpApiBuilder.group(
  Api,
  'emergency',
  (handlers) =>
    Effect.gen(function* () {
      const emergency = yield* Emergency
      return handlers
        .handle('alert', ({ params, payload }) =>
          CurrentUser.use((current) =>
            emergency.alert(
              { id: current.userId, name: current.user.name },
              params.id,
              payload
            )
          )
        )
        .handle('allClear', ({ params, payload }) =>
          CurrentUser.use((current) =>
            emergency.allClear(
              { id: current.userId, name: current.user.name },
              params.id,
              payload
            )
          )
        )
    })
)
