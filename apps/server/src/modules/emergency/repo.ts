import { Context, Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { internalErrors } from '../../infrastructure/db/unexpected.ts'
import { ErrorCapture } from '../../infrastructure/http/errors.ts'

const ALERTS_PER_DAY = 5

const MAILS_PER_RECIPIENT_PER_DAY = 5

const KEEP_DAYS = 7

export class EmergencyRepo extends Context.Service<EmergencyRepo>()(
  '@rodada/server/modules/emergency/EmergencyRepo',
  {
    make: Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient
      const unexpected = internalErrors(yield* ErrorCapture)

      return {
        open: Effect.fn('EmergencyRepo.open')(
          function* (userId: string, id: string) {
            yield* sql`SELECT id FROM "user" WHERE id = ${userId} FOR UPDATE`
            yield* sql`
              DELETE FROM emergency_alerts
              WHERE created_at < now() - make_interval(days => ${KEEP_DAYS})
            `
            const known = yield* sql<{ userId: string }>`
              SELECT user_id FROM emergency_alerts WHERE id = ${id}
            `
            if (known[0]) return known[0].userId === userId ? 'open' : 'foreign'
            const recent = yield* sql`
              SELECT id FROM emergency_alerts
              WHERE user_id = ${userId} AND created_at > now() - interval '1 day'
            `
            if (recent.length >= ALERTS_PER_DAY) return 'limited'
            const created = yield* sql`
              INSERT INTO emergency_alerts (id, user_id) VALUES (${id}, ${userId})
              ON CONFLICT (id) DO NOTHING RETURNING id
            `
            return created.length > 0 ? 'open' : 'foreign'
          },
          sql.withTransaction,
          unexpected
        ),

        claimAlert: Effect.fn('EmergencyRepo.claimAlert')(
          function* (id: string, recipient: string) {
            yield* sql`SELECT pg_advisory_xact_lock(hashtextextended(${recipient}, 0))`
            const sent = yield* sql`
              SELECT 1 FROM emergency_mails
              WHERE alert_id = ${id} AND recipient_hash = ${recipient} AND kind = 'alert'
            `
            if (sent.length > 0) return 'sent'
            const recent = yield* sql`
              SELECT 1 FROM emergency_mails
              WHERE recipient_hash = ${recipient} AND kind = 'alert'
                AND sent_at > now() - interval '1 day'
            `
            if (recent.length >= MAILS_PER_RECIPIENT_PER_DAY) return 'limited'
            yield* sql`
              INSERT INTO emergency_mails (alert_id, recipient_hash, kind)
              VALUES (${id}, ${recipient}, 'alert')
            `
            return 'claimed'
          },
          sql.withTransaction,
          unexpected
        ),

        claimClear: Effect.fn('EmergencyRepo.claimClear')(function* (
          id: string,
          recipient: string
        ) {
          const claimed = yield* sql`
            INSERT INTO emergency_mails (alert_id, recipient_hash, kind)
            SELECT alert_id, recipient_hash, 'clear' FROM emergency_mails
            WHERE alert_id = ${id} AND recipient_hash = ${recipient} AND kind = 'alert'
            ON CONFLICT DO NOTHING RETURNING alert_id
          `
          if (claimed.length > 0) return 'claimed'
          const sent = yield* sql`
            SELECT 1 FROM emergency_mails
            WHERE alert_id = ${id} AND recipient_hash = ${recipient} AND kind = 'clear'
          `
          return sent.length > 0 ? 'sent' : 'limited'
        }, unexpected),

        release: Effect.fn('EmergencyRepo.release')(function* (
          id: string,
          recipient: string,
          kind: 'alert' | 'clear'
        ) {
          yield* sql`
            DELETE FROM emergency_mails
            WHERE alert_id = ${id} AND recipient_hash = ${recipient} AND kind = ${kind}
          `
        }, unexpected),

        owns: Effect.fn('EmergencyRepo.owns')(function* (
          userId: string,
          id: string
        ) {
          const rows = yield* sql`
            SELECT id FROM emergency_alerts WHERE id = ${id} AND user_id = ${userId}
          `
          return rows.length > 0
        }, unexpected),
      }
    }),
  }
) {
  static readonly layer = Layer.effect(EmergencyRepo, EmergencyRepo.make)
}
