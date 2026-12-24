import { Context, Effect, Layer, Schema } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'
import { internalErrors } from '../../infrastructure/db/unexpected.ts'
import { ErrorCapture } from '../../infrastructure/http/errors.ts'

export type RoutingUse = 'plan' | 'search'

const Usage = Schema.Struct({ used: Schema.Int, resetsInS: Schema.Int })

export class RoutingRepo extends Context.Service<RoutingRepo>()(
  '@rodada/server/modules/routing/RoutingRepo',
  {
    make: Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient
      const unexpected = internalErrors(yield* ErrorCapture)

      return {
        use: Effect.fn('RoutingRepo.use')(function* (
          userId: string,
          kind: RoutingUse
        ) {
          return yield* SqlSchema.findOne({
            Request: Schema.Void,
            Result: Usage,
            execute: () => sql`
              INSERT INTO routing_usage (user_id, kind, hour, used)
              VALUES (${userId}, ${kind}, date_trunc('hour', now()), 1)
              ON CONFLICT (user_id, kind) DO UPDATE SET
                hour = EXCLUDED.hour,
                used = CASE
                  WHEN routing_usage.hour = EXCLUDED.hour
                  THEN routing_usage.used + 1
                  ELSE 1
                END
              RETURNING used,
                ceil(extract(epoch FROM hour + interval '1 hour' - now()))::int AS resets_in_s
            `,
          })(undefined)
        }, unexpected),
      }
    }),
  }
) {
  static readonly layer = Layer.effect(RoutingRepo, RoutingRepo.make)
}
