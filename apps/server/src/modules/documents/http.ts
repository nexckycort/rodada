import { Api, CurrentUser } from '@rodada/contracts'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { Documents } from './service.ts'

export const DocumentsHandlers = HttpApiBuilder.group(
  Api,
  'documents',
  (handlers) =>
    Effect.gen(function* () {
      const documents = yield* Documents
      return handlers
        .handle('get', ({ params }) =>
          CurrentUser.use((current) => documents.get(current.userId, params.id))
        )
        .handle('refresh', ({ params, payload }) =>
          CurrentUser.use((current) =>
            documents.refresh(current.userId, params.id, payload)
          )
        )
    })
)
