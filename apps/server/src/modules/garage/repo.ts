import { GarageEntry, type GarageInput } from '@rodada/contracts'
import { Context, Effect, Layer, Schema } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'
import { internalErrors } from '../../infrastructure/db/unexpected.ts'
import { ErrorCapture } from '../../infrastructure/http/errors.ts'

const COLUMNS = 'id, bike_id, data, epoch_ms(edited_at) AS edited_at'

export interface GaragePosition {
  readonly editedAt: number
  readonly id: string
}

export class GarageRepo extends Context.Service<GarageRepo>()(
  '@rodada/server/modules/garage/GarageRepo',
  {
    make: Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient
      const unexpected = internalErrors(yield* ErrorCapture)

      return {
        ownsBike: Effect.fn('GarageRepo.ownsBike')(function* (
          userId: string,
          bikeId: string
        ) {
          const rows = yield* sql`
            SELECT 1 AS owned FROM bikes WHERE id = ${bikeId} AND user_id = ${userId}
          `
          return rows.length > 0
        }, unexpected),

        list: Effect.fn('GarageRepo.list')(function* (
          userId: string,
          bikeId: string,
          after: GaragePosition | null,
          limit: number
        ) {
          return yield* SqlSchema.findAll({
            Request: Schema.Void,
            Result: GarageEntry,
            execute: () => sql`
              SELECT ${sql.literal(COLUMNS)} FROM garage_entries
              WHERE user_id = ${userId} AND bike_id = ${bikeId}
              ${
                after === null
                  ? sql``
                  : sql`AND (edited_at, id) < (${new Date(after.editedAt)}, ${after.id}::uuid)`
              }
              ORDER BY edited_at DESC, id DESC
              LIMIT ${limit}
            `,
          })(undefined)
        }, unexpected),

        upsert: Effect.fn('GarageRepo.upsert')(function* (
          userId: string,
          id: string,
          input: GarageInput
        ) {
          yield* sql`
            INSERT INTO garage_entries ${sql.insert({
              id,
              userId,
              bikeId: input.bikeId,
              data: JSON.stringify(input.data),
              editedAt: new Date(input.editedAt),
            })}
            ON CONFLICT (id) DO UPDATE
            SET bike_id = EXCLUDED.bike_id, data = EXCLUDED.data, edited_at = EXCLUDED.edited_at
            WHERE garage_entries.user_id = EXCLUDED.user_id
              AND garage_entries.edited_at <= EXCLUDED.edited_at
          `
          return yield* SqlSchema.findOneOption({
            Request: Schema.Void,
            Result: GarageEntry,
            execute: () => sql`
              SELECT ${sql.literal(COLUMNS)} FROM garage_entries
              WHERE id = ${id} AND user_id = ${userId}
            `,
          })(undefined)
        }, unexpected),

        remove: Effect.fn('GarageRepo.remove')(function* (
          userId: string,
          id: string
        ) {
          const rows = yield* sql`
            DELETE FROM garage_entries WHERE id = ${id} AND user_id = ${userId}
            RETURNING id
          `
          return rows.length > 0
        }, unexpected),
      }
    }),
  }
) {
  static readonly layer = Layer.effect(GarageRepo, GarageRepo.make)
}
