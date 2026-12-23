import { MaintenanceRecord, type MaintenanceInput } from '@rodada/contracts'
import { Context, Effect, Layer, Schema } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'
import { internalErrors } from '../../infrastructure/db/unexpected.ts'
import { excludedSet } from '../../infrastructure/db/upsert.ts'
import { ErrorCapture } from '../../infrastructure/http/errors.ts'

const COLUMNS =
  'id, bike_id, kind, odometer_km, note, epoch_ms(performed_at) AS performed_at, epoch_ms(created_at) AS created_at'
const UPDATABLE = ['kind', 'odometerKm', 'note', 'performedAt'] as const

const ListRequest = Schema.Struct({
  after: Schema.NullOr(Schema.String),
  limit: Schema.Int,
})

export class MaintenanceRepo extends Context.Service<MaintenanceRepo>()(
  '@rodada/server/modules/maintenance/MaintenanceRepo',
  {
    make: Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient
      const unexpected = internalErrors(yield* ErrorCapture)

      return {
        owns: Effect.fn('MaintenanceRepo.owns')(function* (
          userId: string,
          bikeId: string
        ) {
          const rows = yield* sql`
            SELECT 1 AS owned FROM bikes WHERE id = ${bikeId} AND user_id = ${userId}
          `
          return rows.length > 0
        }, unexpected),

        list: Effect.fn('MaintenanceRepo.list')(function* (
          userId: string,
          bikeId: string,
          cursor: { readonly after: string | null; readonly limit: number }
        ) {
          return yield* SqlSchema.findAll({
            Request: ListRequest,
            Result: MaintenanceRecord,
            execute: ({ after, limit }) => sql`
              SELECT ${sql.literal(COLUMNS)}
              FROM maintenance_records
              WHERE user_id = ${userId} AND bike_id = ${bikeId}
                ${
                  after === null
                    ? sql``
                    : sql`AND (performed_at, id) < (
                        SELECT performed_at, id FROM maintenance_records WHERE id = ${after}
                      )`
                }
              ORDER BY performed_at DESC, id DESC
              LIMIT ${limit + 1}
            `,
          })({ after: cursor.after, limit: cursor.limit })
        }, unexpected),

        upsert: Effect.fn('MaintenanceRepo.upsert')(function* (
          userId: string,
          bikeId: string,
          id: string,
          input: MaintenanceInput
        ) {
          const row = {
            id,
            bikeId,
            userId,
            kind: input.kind,
            performedAt: new Date(input.performedAt),
            odometerKm: input.odometerKm,
            note: input.note,
          }
          return yield* SqlSchema.findOneOption({
            Request: Schema.Void,
            Result: MaintenanceRecord,
            execute: () => sql`
              INSERT INTO maintenance_records ${sql.insert(row)}
              ON CONFLICT (id) DO UPDATE
              SET ${excludedSet(sql, UPDATABLE)}
              WHERE maintenance_records.user_id = EXCLUDED.user_id
              RETURNING ${sql.literal(COLUMNS)}
            `,
          })(undefined)
        }, unexpected),

        remove: Effect.fn('MaintenanceRepo.remove')(function* (
          userId: string,
          bikeId: string,
          id: string
        ) {
          const rows = yield* sql`
            DELETE FROM maintenance_records
            WHERE id = ${id} AND bike_id = ${bikeId} AND user_id = ${userId}
            RETURNING id
          `
          return rows.length > 0
        }, unexpected),
      }
    }),
  }
) {
  static readonly layer = Layer.effect(MaintenanceRepo, MaintenanceRepo.make)
}
