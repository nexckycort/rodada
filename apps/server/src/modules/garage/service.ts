import {
  BikeNotFound,
  GarageEntryNotFound,
  type GarageInput,
  type PageQuery,
} from '@rodada/contracts'
import { Context, Effect, Layer, Option, Schema } from 'effect'
import {
  DEFAULT_LIMIT,
  decodeCursor,
  encodeCursor,
} from '../../infrastructure/http/pagination.ts'
import { GarageRepo } from './repo.ts'

const Position = Schema.Struct({ editedAt: Schema.Number, id: Schema.String })

export class Garage extends Context.Service<Garage>()(
  '@rodada/server/modules/garage/Garage',
  {
    make: Effect.gen(function* () {
      const repo = yield* GarageRepo

      return {
        list: Effect.fn('Garage.list')(function* (
          userId: string,
          bikeId: string,
          query: PageQuery
        ) {
          if (!(yield* repo.ownsBike(userId, bikeId)))
            return yield* new BikeNotFound()
          const after =
            query.cursor === undefined
              ? null
              : yield* decodeCursor(Position, query.cursor)
          const limit = query.limit ?? DEFAULT_LIMIT
          const rows = yield* repo.list(userId, bikeId, after, limit + 1)
          const data = rows.slice(0, limit)
          const last = data.at(-1)
          return {
            data,
            nextCursor:
              rows.length > limit && last
                ? encodeCursor(Position, {
                    editedAt: last.editedAt,
                    id: last.id,
                  })
                : null,
          }
        }),

        upsert: Effect.fn('Garage.upsert')(function* (
          userId: string,
          id: string,
          input: GarageInput
        ) {
          if (!(yield* repo.ownsBike(userId, input.bikeId)))
            return yield* new BikeNotFound()
          const saved = yield* repo.upsert(userId, id, input)
          if (Option.isNone(saved)) return yield* new GarageEntryNotFound()
          return saved.value
        }),

        remove: Effect.fn('Garage.remove')(function* (
          userId: string,
          id: string
        ) {
          if (!(yield* repo.remove(userId, id)))
            return yield* new GarageEntryNotFound()
          return undefined
        }),
      }
    }),
  }
) {
  static readonly layer = Layer.effect(Garage, Garage.make)
}
