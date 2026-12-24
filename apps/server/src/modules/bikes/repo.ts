import { Bike, type BikeInput } from '@rodada/contracts'
import { Context, Effect, Layer, Schema, String } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'
import { internalErrors } from '../../infrastructure/db/unexpected.ts'
import { excludedSet } from '../../infrastructure/db/upsert.ts'
import { ErrorCapture } from '../../infrastructure/http/errors.ts'

export const BIKE_FIELDS = [
  'name',
  'brand',
  'model',
  'cc',
  'odometerKm',
  'kmPerLiter',
  'fuelPricePerLiter',
  'fuelUnit',
  'plate',
  'year',
  'tankLiters',
] as const

export class BikesRepo extends Context.Service<BikesRepo>()(
  '@rodada/server/modules/bikes/BikesRepo',
  {
    make: Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient
      const unexpected = internalErrors(yield* ErrorCapture)
      const columns = sql.literal(
        `id, ${BIKE_FIELDS.map(String.camelToSnake).join(', ')}, epoch_ms(updated_at) AS updated_at`
      )

      return {
        list: Effect.fn('BikesRepo.list')(function* (userId: string) {
          return yield* SqlSchema.findAll({
            Request: Schema.String,
            Result: Bike,
            execute: (id) => sql`
              SELECT ${columns} FROM bikes
              WHERE user_id = ${id}
              ORDER BY created_at, id
            `,
          })(userId)
        }, unexpected),

        upsert: Effect.fn('BikesRepo.upsert')(function* (
          userId: string,
          id: string,
          input: BikeInput
        ) {
          const row = {
            id,
            userId,
            ...input,
            fuelPricePerLiter:
              input.fuelPricePerLiter &&
              JSON.stringify(input.fuelPricePerLiter),
          }
          return yield* SqlSchema.findOneOption({
            Request: Schema.Void,
            Result: Bike,
            execute: () => sql`
              INSERT INTO bikes ${sql.insert(row)}
              ON CONFLICT (id) DO UPDATE
              SET ${excludedSet(sql, BIKE_FIELDS)}, updated_at = now()
              WHERE bikes.user_id = EXCLUDED.user_id
              RETURNING ${columns}
            `,
          })(undefined)
        }, unexpected),

        remove: Effect.fn('BikesRepo.remove')(function* (
          userId: string,
          id: string
        ) {
          const rows = yield* sql`
            DELETE FROM bikes WHERE id = ${id} AND user_id = ${userId}
            RETURNING id
          `
          return rows.length > 0
        }, unexpected),
      }
    }),
  }
) {
  static readonly layer = Layer.effect(BikesRepo, BikesRepo.make)
}
