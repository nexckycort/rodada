import { Api, CurrentUser } from '@rodada/contracts'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { Sync } from './service.ts'

export const SyncHandlers = HttpApiBuilder.group(Api, 'sync', (handlers) =>
  Effect.gen(function* () {
    const sync = yield* Sync
    return handlers.handle('changes', ({ query }) =>
      CurrentUser.use((current) => sync.changes(current.userId, query))
    )
  })
)
