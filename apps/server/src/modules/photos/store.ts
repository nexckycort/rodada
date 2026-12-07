import { rm } from 'node:fs/promises'
import { join } from 'node:path'
import { Context, Effect, Layer, Option } from 'effect'
import { env } from '../../config/env.ts'

export class PhotoStore extends Context.Service<
  PhotoStore,
  {
    put(id: string, bytes: Uint8Array): Effect.Effect<void>
    get(id: string): Effect.Effect<Option.Option<Uint8Array>>
    remove(ids: readonly string[]): Effect.Effect<void>
  }
>()('@rodada/server/modules/photos/PhotoStore') {
  static readonly layerDisk = Layer.effect(
    PhotoStore,
    Effect.gen(function* () {
      const dir = yield* env.uploadsDir
      const pathOf = (id: string) => join(dir, 'photos', `${id}.jpg`)

      return PhotoStore.of({
        put: Effect.fn('PhotoStore.put')(function* (id, bytes) {
          yield* Effect.promise(() => Bun.write(pathOf(id), bytes))
        }),

        get: Effect.fn('PhotoStore.get')(function* (id) {
          const file = Bun.file(pathOf(id))
          if (!(yield* Effect.promise(() => file.exists()))) {
            return Option.none()
          }
          return Option.some(
            new Uint8Array(yield* Effect.promise(() => file.arrayBuffer()))
          )
        }),

        remove: Effect.fn('PhotoStore.remove')(function* (ids) {
          yield* Effect.forEach(
            ids,
            (id) => Effect.promise(() => rm(pathOf(id), { force: true })),
            { concurrency: 8, discard: true }
          )
        }),
      })
    })
  )
}
