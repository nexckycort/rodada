import type { LivePosition } from '@rodada/contracts'
import { Context, Effect, Layer, Schema } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'
import { internalErrors } from '../../infrastructure/db/unexpected.ts'
import { ErrorCapture } from '../../infrastructure/http/errors.ts'

const StoredShare = Schema.Struct({
  id: Schema.String,
  token: Schema.String,
  expiresAt: Schema.Number,
})

export const WatchedRider = Schema.Struct({
  name: Schema.String,
  position: Schema.NullOr(
    Schema.Struct({
      lat: Schema.Number,
      lon: Schema.Number,
      ageS: Schema.Number,
    })
  ),
})

export class LiveRepo extends Context.Service<LiveRepo>()(
  '@rodada/server/modules/live/LiveRepo',
  {
    make: Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient
      const unexpected = internalErrors(yield* ErrorCapture)

      return {
        start: Effect.fn('LiveRepo.start')(
          function* (userId: string, id: string, hours: number) {
            yield* sql`DELETE FROM live_shares WHERE expires_at <= now()`
            yield* sql`DELETE FROM live_shares WHERE user_id = ${userId} AND id <> ${id}`
            yield* sql`
              INSERT INTO live_shares (id, user_id, expires_at)
              VALUES (${id}, ${userId}, now() + make_interval(hours => ${hours}))
              ON CONFLICT (id) DO NOTHING
            `
            return yield* SqlSchema.findOneOption({
              Request: Schema.Void,
              Result: StoredShare,
              execute: () => sql`
                SELECT id, token, epoch_ms(expires_at) AS expires_at
                FROM live_shares WHERE id = ${id} AND user_id = ${userId}
              `,
            })(undefined)
          },
          sql.withTransaction,
          unexpected
        ),

        move: Effect.fn('LiveRepo.move')(function* (
          userId: string,
          id: string,
          position: LivePosition
        ) {
          const at = new Date(position.at)
          const rows = yield* sql`
            UPDATE live_shares SET
              lat = CASE WHEN located_at > ${at} THEN lat ELSE ${position.lat} END,
              lon = CASE WHEN located_at > ${at} THEN lon ELSE ${position.lon} END,
              located_at = GREATEST(located_at, ${at})
            WHERE id = ${id} AND user_id = ${userId} AND expires_at > now()
            RETURNING id
          `
          return rows.length > 0
        }, unexpected),

        stop: Effect.fn('LiveRepo.stop')(function* (
          userId: string,
          id: string
        ) {
          const rows = yield* sql`
            DELETE FROM live_shares WHERE id = ${id} AND user_id = ${userId}
            RETURNING id
          `
          return rows.length > 0
        }, unexpected),

        watch: Effect.fn('LiveRepo.watch')(function* (token: string) {
          return yield* SqlSchema.findOneOption({
            Request: Schema.Void,
            Result: WatchedRider,
            execute: () => sql`
              SELECT u.name,
                CASE WHEN l.located_at IS NULL THEN NULL ELSE json_build_object(
                  'lat', l.lat,
                  'lon', l.lon,
                  'ageS', GREATEST(0, round(extract(epoch FROM now() - l.located_at)))
                ) END AS position
              FROM live_shares l JOIN "user" u ON u.id = l.user_id
              WHERE l.token = ${token} AND l.expires_at > now()
            `,
          })(undefined)
        }, unexpected),
      }
    }),
  }
) {
  static readonly layer = Layer.effect(LiveRepo, LiveRepo.make)
}
