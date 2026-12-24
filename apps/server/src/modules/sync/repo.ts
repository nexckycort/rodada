import { SyncChange } from '@rodada/contracts'
import { Context, Effect, Layer, Schema, String } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'
import { internalErrors } from '../../infrastructure/db/unexpected.ts'
import { ErrorCapture } from '../../infrastructure/http/errors.ts'
import { BIKE_FIELDS } from '../bikes/repo.ts'

const ChangeRow = Schema.Struct({
  ...SyncChange.fields,
  revision: Schema.Number,
})

export class SyncRepo extends Context.Service<SyncRepo>()(
  '@rodada/server/modules/sync/SyncRepo',
  {
    make: Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient
      const unexpected = internalErrors(yield* ErrorCapture)
      const bikeFields = sql.literal(
        BIKE_FIELDS.map(
          (field) => `'${field}', b.${String.camelToSnake(field)}`
        ).join(', ')
      )

      return {
        changes: Effect.fn('SyncRepo.changes')(function* (
          userId: string,
          after: number,
          limit: number
        ) {
          return yield* SqlSchema.findAll({
            Request: Schema.Void,
            Result: ChangeRow,
            execute: () => sql`
              SELECT c.entity, c.entity_id AS id, c.deleted,
                c.revision::double precision AS revision,
                CASE WHEN b.id IS NULL THEN NULL ELSE json_build_object(
                  'id', b.id, ${bikeFields}, 'updatedAt', epoch_ms(b.updated_at)
                ) END AS bike,
                CASE WHEN g.id IS NULL THEN NULL ELSE json_build_object(
                  'id', g.id, 'bikeId', g.bike_id, 'editedAt', epoch_ms(g.edited_at), 'data', g.data
                ) END AS garage,
                CASE WHEN r.id IS NULL THEN NULL ELSE json_build_object(
                  'editedAt', epoch_ms(r.edited_at),
                  'photos', COALESCE((
                    SELECT json_agg(json_build_object('id', p.id, 'stopId', p.stop_id) ORDER BY p.id)
                    FROM stop_photos p WHERE p.ride_id = r.id
                  ), '[]')
                ) END AS ride
              FROM sync_changes c
              LEFT JOIN bikes b ON c.entity = 'bike' AND b.id = c.entity_id AND b.user_id = c.user_id
              LEFT JOIN garage_entries g ON c.entity = 'garage' AND g.id = c.entity_id AND g.user_id = c.user_id
              LEFT JOIN rides r ON c.entity = 'ride' AND r.id = c.entity_id AND r.user_id = c.user_id
              WHERE c.user_id = ${userId} AND c.revision > ${after}
              ORDER BY c.revision
              LIMIT ${limit}
            `,
          })(undefined)
        }, unexpected),
      }
    }),
  }
) {
  static readonly layer = Layer.effect(SyncRepo, SyncRepo.make)
}
