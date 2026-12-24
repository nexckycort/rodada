import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  yield* sql`
    CREATE TABLE emergency_alerts (
      id uuid PRIMARY KEY,
      user_id text NOT NULL REFERENCES "user" ("id") ON DELETE CASCADE,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `
  yield* sql`
    CREATE INDEX emergency_alerts_user_idx ON emergency_alerts (user_id, created_at)
  `
  yield* sql`
    CREATE TABLE emergency_mails (
      alert_id uuid NOT NULL REFERENCES emergency_alerts (id) ON DELETE CASCADE,
      recipient_hash text NOT NULL,
      kind text NOT NULL CHECK (kind IN ('alert', 'clear')),
      sent_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (alert_id, recipient_hash, kind)
    )
  `
  yield* sql`
    CREATE INDEX emergency_mails_recipient_idx ON emergency_mails (recipient_hash, sent_at)
  `
})
