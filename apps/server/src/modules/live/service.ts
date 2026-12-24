import { type LivePosition, LiveShareNotFound } from '@rodada/contracts'
import { Context, Effect, Layer, Option } from 'effect'
import { env } from '../../config/env.ts'
import { LiveRepo } from './repo.ts'

const SHARE_HOURS = 12

export class Live extends Context.Service<Live>()(
  '@rodada/server/modules/live/Live',
  {
    make: Effect.gen(function* () {
      const repo = yield* LiveRepo
      const publicUrl = yield* env.betterAuthUrl

      return {
        start: Effect.fn('Live.start')(function* (userId: string, id: string) {
          const share = yield* repo.start(userId, id, SHARE_HOURS)
          if (Option.isNone(share)) return yield* new LiveShareNotFound()
          return {
            id: share.value.id,
            url: new URL(`/live/${share.value.token}`, publicUrl).href,
            expiresAt: share.value.expiresAt,
          }
        }),

        move: Effect.fn('Live.move')(function* (
          userId: string,
          id: string,
          position: LivePosition
        ) {
          if (!(yield* repo.move(userId, id, position)))
            return yield* new LiveShareNotFound()
          return undefined
        }),

        stop: Effect.fn('Live.stop')(function* (userId: string, id: string) {
          if (!(yield* repo.stop(userId, id)))
            return yield* new LiveShareNotFound()
          return undefined
        }),

        watch: Effect.fn('Live.watch')(function* (token: string) {
          const rider = yield* repo.watch(token)
          if (Option.isNone(rider)) return yield* new LiveShareNotFound()
          return rider.value
        }),
      }
    }),
  }
) {
  static readonly layer = Layer.effect(Live, Live.make)
}
