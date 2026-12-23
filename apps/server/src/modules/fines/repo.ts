import { Fine } from '@rodada/contracts'
import { Context, Effect, Layer, Option, Schema } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'
import { internalErrors } from '../../infrastructure/db/unexpected.ts'
import { ErrorCapture } from '../../infrastructure/http/errors.ts'

export type StoredStatement = {
  readonly plate: string
  readonly fines: readonly Fine[]
  readonly total: number
  readonly checkedAt: number
}

const PlateRow = Schema.Struct({
  exists: Schema.Boolean,
  plate: Schema.NullOr(Schema.String),
})

const StatementRow = Schema.Struct({
  exists: Schema.Boolean,
  statement: Schema.NullOr(
    Schema.Struct({
      plate: Schema.String,
      fines: Schema.Array(Fine),
      total: Schema.Number,
      checkedAt: Schema.Int,
    })
  ),
})

export type FinesBike = {
  readonly exists: boolean
  readonly plate: string | null
}

export type FinesBikeStatement = {
  readonly exists: boolean
  readonly statement: StoredStatement | null
}

export class FinesRepo extends Context.Service<FinesRepo>()(
  '@rodada/server/modules/fines/FinesRepo',
  {
    make: Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient
      const unexpected = internalErrors(yield* ErrorCapture)

      return {
        plate: Effect.fn('FinesRepo.plate')(function* (
          userId: string,
          bikeId: string
        ) {
          const row = Option.getOrNull(
            yield* SqlSchema.findOneOption({
              Request: Schema.Void,
              Result: PlateRow,
              execute: () => sql`
                SELECT TRUE AS exists,
                  d.plate
                FROM bikes b
                LEFT JOIN bike_documents d ON d.bike_id = b.id
                WHERE b.id = ${bikeId} AND b.user_id = ${userId}
              `,
            })(undefined)
          )
          return row ?? { exists: false, plate: null }
        }, unexpected),

        find: Effect.fn('FinesRepo.find')(function* (
          userId: string,
          bikeId: string
        ) {
          const row = Option.getOrNull(
            yield* SqlSchema.findOneOption({
              Request: Schema.Void,
              Result: StatementRow,
              execute: () => sql`
                SELECT TRUE AS exists,
                  CASE
                    WHEN s.bike_id IS NULL THEN NULL
                    ELSE json_build_object(
                      'plate', s.plate,
                      'fines', s.fines,
                      'total', s.total,
                      'checkedAt', epoch_ms(s.checked_at)
                    )
                  END AS statement
                FROM bikes b
                LEFT JOIN bike_fine_statement s ON s.bike_id = b.id
                WHERE b.id = ${bikeId} AND b.user_id = ${userId}
              `,
            })(undefined)
          )
          if (row === null) return { exists: false, statement: null }
          return {
            exists: row.exists,
            statement: row.statement,
          }
        }, unexpected),

        write: Effect.fn('FinesRepo.write')(function* (
          userId: string,
          bikeId: string,
          statement: StoredStatement
        ) {
          yield* sql`
          INSERT INTO bike_fine_statement (bike_id, plate, total, checked_at, fines)
          SELECT ${bikeId}, ${statement.plate}, ${statement.total}, ${new Date(statement.checkedAt)}, ${JSON.stringify([...statement.fines])}::jsonb
          WHERE EXISTS (
            SELECT 1 FROM bikes WHERE id = ${bikeId} AND user_id = ${userId}
          )
          ON CONFLICT (bike_id) DO UPDATE
          SET plate = EXCLUDED.plate,
            total = EXCLUDED.total,
            checked_at = EXCLUDED.checked_at,
            fines = EXCLUDED.fines
        `
        }, unexpected),
      }
    }),
  }
) {
  static readonly layer = Layer.effect(FinesRepo, FinesRepo.make)
}
