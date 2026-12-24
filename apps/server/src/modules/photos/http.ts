import { Api, CurrentUser } from '@rodada/contracts'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { Photos } from './service.ts'

export const PhotosHandlers = HttpApiBuilder.group(Api, 'photos', (handlers) =>
  Effect.gen(function* () {
    const photos = yield* Photos
    return handlers
      .handle('upload', ({ params, payload }) =>
        CurrentUser.use((current) =>
          photos.upload({ ...params, userId: current.userId }, payload)
        )
      )
      .handle('get', ({ params }) =>
        CurrentUser.use((current) => photos.get(current.userId, params.photoId))
      )
      .handle('remove', ({ params }) =>
        CurrentUser.use((current) =>
          photos.remove(current.userId, params.photoId)
        )
      )
  })
)
