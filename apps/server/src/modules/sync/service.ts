import type { PageQuery } from '@rodada/contracts'
import { Context, Effect, Layer, Schema } from 'effect'
import {
  decodeCursor,
  encodeCursor,
} from '../../infrastructure/http/pagination.ts'
import { SyncRepo } from './repo.ts'

const Position = Schema.Struct({ revision: Schema.Number })

const DEFAULT_CHANGES = 100

export class Sync extends Context.Service<Sync>()(
  '@rodada/server/modules/sync/Sync',
  {
    make: Effect.gen(function* () {
      const repo = yield* SyncRepo

      return {
        changes: Effect.fn('Sync.changes')(function* (
          userId: string,
          query: PageQuery
        ) {
          const after =
            query.cursor === undefined
              ? 0
              : (yield* decodeCursor(Position, query.cursor)).revision
          const limit = query.limit ?? DEFAULT_CHANGES
          const rows = yield* repo.changes(userId, after, limit + 1)
          const page = rows.slice(0, limit)
          const last = page.at(-1)
          return {
            data: page.map(({ entity, id, deleted, bike, garage, ride }) => ({
              entity,
              id,
              deleted,
              bike,
              garage,
              ride,
            })),
            cursor: last
              ? encodeCursor(Position, { revision: last.revision })
              : (query.cursor ?? null),
            hasMore: rows.length > limit,
          }
        }),
      }
    }),
  }
) {
  static readonly layer = Layer.effect(Sync, Sync.make)
}
