import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  yield* sql`
    CREATE TABLE maintenance_records (
      id uuid PRIMARY KEY,
      bike_id uuid NOT NULL REFERENCES bikes (id) ON DELETE CASCADE,
      user_id text NOT NULL,
      kind text NOT NULL,
      performed_at timestamptz NOT NULL,
      odometer_km double precision,
      note text,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `
  yield* sql`
    CREATE INDEX maintenance_records_bike_idx
    ON maintenance_records (user_id, bike_id, performed_at DESC, id DESC)
  `
})
