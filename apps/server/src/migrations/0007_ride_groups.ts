import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  yield* sql`
    CREATE TABLE ride_groups (
      id uuid PRIMARY KEY,
      name text NOT NULL,
      code text NOT NULL UNIQUE,
      meeting_name text,
      meeting_lat double precision,
      meeting_lon double precision,
      expires_at timestamptz NOT NULL
    )
  `
  yield* sql`CREATE INDEX ride_groups_expires_idx ON ride_groups (expires_at)`
  yield* sql`
    CREATE TABLE ride_group_members (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      group_id uuid NOT NULL REFERENCES ride_groups (id) ON DELETE CASCADE,
      user_id text NOT NULL UNIQUE REFERENCES "user" ("id") ON DELETE CASCADE,
      joined_at timestamptz NOT NULL DEFAULT clock_timestamp(),
      sent_at bigint,
      lat double precision,
      lon double precision,
      located_at timestamptz,
      stopped_s integer
    )
  `
  yield* sql`CREATE INDEX ride_group_members_group_idx ON ride_group_members (group_id)`
  yield* sql`
    CREATE TABLE ride_group_bans (
      group_id uuid NOT NULL REFERENCES ride_groups (id) ON DELETE CASCADE,
      user_id text NOT NULL REFERENCES "user" ("id") ON DELETE CASCADE,
      PRIMARY KEY (group_id, user_id)
    )
  `
  yield* sql`
    CREATE TABLE ride_group_attempts (
      key text PRIMARY KEY,
      count integer NOT NULL,
      resets_at timestamptz NOT NULL
    )
  `
})
