import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  yield* sql`
    CREATE TABLE live_shares (
      id uuid PRIMARY KEY,
      user_id text NOT NULL REFERENCES "user" ("id") ON DELETE CASCADE,
      token uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
      expires_at timestamptz NOT NULL,
      lat double precision,
      lon double precision,
      located_at timestamptz
    )
  `
  yield* sql`CREATE INDEX live_shares_user_idx ON live_shares (user_id)`
  yield* sql`CREATE INDEX live_shares_expires_idx ON live_shares (expires_at)`
})
