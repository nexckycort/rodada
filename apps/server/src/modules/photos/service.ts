import { PhotoNotFound, StopNotFound } from '@rodada/contracts'
import { Context, Effect, Layer, Option, Stream } from 'effect'
import { type PhotoTarget, PhotosRepo } from './repo.ts'
import { PhotoStore } from './store.ts'

export class Photos extends Context.Service<Photos>()(
  '@rodada/server/modules/photos/Photos',
  {
    make: Effect.gen(function* () {
      const repo = yield* PhotosRepo
      const store = yield* PhotoStore

      return {
        upload: Effect.fn('Photos.upload')(function* <E>(
          target: PhotoTarget,
          body: Stream.Stream<Uint8Array, E>
        ) {
          const bytes = Buffer.concat(yield* Stream.runCollect(body))
          if (!(yield* repo.claim(target, bytes.length))) {
            return yield* new StopNotFound()
          }
          yield* store.put(target.photoId, bytes)
          return { id: target.photoId, url: `/api/photos/${target.photoId}` }
        }),

        get: Effect.fn('Photos.get')(function* (
          userId: string,
          photoId: string
        ) {
          if (!(yield* repo.owns(userId, photoId))) {
            return yield* new PhotoNotFound()
          }
          const bytes = yield* store.get(photoId)
          if (Option.isNone(bytes)) return yield* new PhotoNotFound()
          return bytes.value
        }),

        remove: Effect.fn('Photos.remove')(function* (
          userId: string,
          photoId: string
        ) {
          if (!(yield* repo.remove(userId, photoId))) {
            return yield* new PhotoNotFound()
          }
          return yield* store.remove([photoId])
        }),
      }
    }),
  }
) {
  static readonly layer = Layer.effect(Photos, Photos.make)
}
