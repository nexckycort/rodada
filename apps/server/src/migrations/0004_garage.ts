import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  yield* sql`
    ALTER TABLE bikes
      ADD COLUMN plate text,
      ADD COLUMN year integer,
      ADD COLUMN tank_liters double precision
  `

  yield* sql`
    CREATE TABLE garage_entries (
      id uuid PRIMARY KEY,
      user_id text NOT NULL REFERENCES "user" ("id") ON DELETE CASCADE,
      bike_id uuid NOT NULL REFERENCES bikes (id) ON DELETE CASCADE,
      data jsonb NOT NULL,
      edited_at timestamptz NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `
  yield* sql`
    CREATE INDEX garage_entries_bike_idx
    ON garage_entries (user_id, bike_id, edited_at DESC, id DESC)
  `

  yield* sql`
    INSERT INTO garage_entries (id, user_id, bike_id, data, edited_at, created_at)
    SELECT m.id, b.user_id, m.bike_id,
      jsonb_build_object(
        'type', 'service',
        'kind', m.kind,
        'performedAt', epoch_ms(m.performed_at),
        'odometerKm', m.odometer_km,
        'cost', NULL,
        'workshop', NULL,
        'note', m.note
      ),
      m.created_at, m.created_at
    FROM maintenance_records m JOIN bikes b ON b.id = m.bike_id
  `
  yield* sql`DROP TABLE maintenance_records`
})
