import { Api, CurrentUser } from '@rodada/contracts'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { Fines } from './service.ts'

export const FinesHandlers = HttpApiBuilder.group(Api, 'fines', (handlers) =>
  Effect.gen(function* () {
    const fines = yield* Fines
    return handlers
      .handle('summary', ({ params }) =>
        CurrentUser.use((current) => fines.summary(current.userId, params.id))
      )
      .handle('list', ({ params, query }) =>
        CurrentUser.use((current) =>
          fines.list(current.userId, params.id, query)
        )
      )
      .handle('refresh', ({ params }) =>
        CurrentUser.use((current) => fines.refresh(current.userId, params.id))
      )
  })
)
