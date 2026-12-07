import {
  type PageQuery,
  type RideInput,
  RideNotFound,
  type TotalsQuery,
} from '@rodada/contracts'
import { Context, Effect, Layer, Option, Schema } from 'effect'
import {
  DEFAULT_LIMIT,
  decodeCursor,
  encodeCursor,
} from '../../infrastructure/http/pagination.ts'
import { PhotoStore } from '../photos/store.ts'
import { RidesRepo } from './repo.ts'

const Position = Schema.Struct({ startedAt: Schema.Number, id: Schema.String })

export class Rides extends Context.Service<Rides>()(
  '@rodada/server/modules/rides/Rides',
  {
    make: Effect.gen(function* () {
      const repo = yield* RidesRepo
      const photos = yield* PhotoStore

      const get = Effect.fn('Rides.get')(function* (
        userId: string,
        id: string
      ) {
        const ride = yield* repo.find(userId, id)
        if (Option.isNone(ride)) return yield* new RideNotFound()
        return ride.value
      })

      return {
        get,

        list: Effect.fn('Rides.list')(function* (
          userId: string,
          query: PageQuery
        ) {
          const after =
            query.cursor === undefined
              ? Option.none()
              : Option.some(yield* decodeCursor(Position, query.cursor))
          const limit = query.limit ?? DEFAULT_LIMIT
          const rows = yield* repo.list(userId, after, limit + 1)
          const data = rows.slice(0, limit)
          const last = data.at(-1)
          return {
            data,
            nextCursor:
              rows.length > limit && last
                ? encodeCursor(Position, {
                    startedAt: last.startedAt,
                    id: last.id,
                  })
                : null,
          }
        }),

        upsert: Effect.fn('Rides.upsert')(function* (
          userId: string,
          id: string,
          input: RideInput
        ) {
          const removedPhotos = yield* repo.upsert(userId, id, input)
          if (Option.isNone(removedPhotos)) return yield* new RideNotFound()
          yield* photos.remove(removedPhotos.value)
          return yield* get(userId, id)
        }),

        remove: Effect.fn('Rides.remove')(function* (
          userId: string,
          id: string
        ) {
          const removedPhotos = yield* repo.remove(userId, id)
          if (Option.isNone(removedPhotos)) return yield* new RideNotFound()
          return yield* photos.remove(removedPhotos.value)
        }),

        totals: Effect.fn('Rides.totals')(function* (
          userId: string,
          query: TotalsQuery
        ) {
          return yield* repo.totals(userId, query)
        }),
      }
    }),
  }
) {
  static readonly layer = Layer.effect(Rides, Rides.make)
}
