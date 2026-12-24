import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  yield* sql`
    CREATE TABLE routing_usage (
      user_id text NOT NULL REFERENCES "user" ("id") ON DELETE CASCADE,
      kind text NOT NULL CHECK (kind IN ('plan', 'search')),
      hour timestamptz NOT NULL,
      used integer NOT NULL,
      PRIMARY KEY (user_id, kind)
    )
  `
})
