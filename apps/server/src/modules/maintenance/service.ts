import {
  type MaintenanceInput,
  type PageQuery,
  BikeNotFound,
} from '@rodada/contracts'
import { Context, Effect, Layer, Option, Schema } from 'effect'
import {
  DEFAULT_LIMIT,
  decodeCursor,
  encodeCursor,
} from '../../infrastructure/http/pagination.ts'
import { MaintenanceRepo } from './repo.ts'

const Position = Schema.Struct({ id: Schema.String })

export class Maintenance extends Context.Service<Maintenance>()(
  '@rodada/server/modules/maintenance/Maintenance',
  {
    make: Effect.gen(function* () {
      const repo = yield* MaintenanceRepo

      return {
        list: Effect.fn('Maintenance.list')(function* (
          userId: string,
          bikeId: string,
          query: PageQuery
        ) {
          if (!(yield* repo.owns(userId, bikeId))) {
            return yield* new BikeNotFound()
          }
          const limit = query.limit ?? DEFAULT_LIMIT
          const after =
            query.cursor === undefined
              ? null
              : (yield* decodeCursor(Position, query.cursor)).id
          const rows = yield* repo.list(userId, bikeId, { after, limit })
          const data = rows.slice(0, limit)
          const last = data.at(-1)
          return {
            data,
            nextCursor:
              rows.length > limit && last !== undefined
                ? encodeCursor(Position, { id: last.id })
                : null,
          }
        }),

        upsert: Effect.fn('Maintenance.upsert')(function* (
          userId: string,
          bikeId: string,
          id: string,
          input: MaintenanceInput
        ) {
          if (!(yield* repo.owns(userId, bikeId))) {
            return yield* new BikeNotFound()
          }
          const saved = yield* repo.upsert(userId, bikeId, id, input)
          if (Option.isNone(saved)) return yield* new BikeNotFound()
          return saved.value
        }),

        remove: Effect.fn('Maintenance.remove')(function* (
          userId: string,
          bikeId: string,
          id: string
        ) {
          const removed = yield* repo.remove(userId, bikeId, id)
          return yield* removed ? Effect.void : Effect.fail(new BikeNotFound())
        }),
      }
    }),
  }
) {
  static readonly layer = Layer.effect(Maintenance, Maintenance.make).pipe(
    Layer.provide(MaintenanceRepo.layer)
  )
}
