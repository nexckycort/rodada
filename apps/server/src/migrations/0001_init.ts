import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient

  yield* sql`CREATE EXTENSION IF NOT EXISTS postgis`

  yield* sql`
    CREATE FUNCTION epoch_ms(value timestamptz) RETURNS double precision
    LANGUAGE sql IMMUTABLE STRICT
    RETURN floor(extract(epoch FROM value) * 1000)
  `

  yield* sql`
    CREATE TABLE "user" (
      "id" text NOT NULL PRIMARY KEY,
      "name" text NOT NULL,
      "email" text NOT NULL UNIQUE,
      "emailVerified" boolean NOT NULL,
      "image" text,
      "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
      "updatedAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL
    )
  `

  yield* sql`
    CREATE TABLE "session" (
      "id" text NOT NULL PRIMARY KEY,
      "expiresAt" timestamptz NOT NULL,
      "token" text NOT NULL UNIQUE,
      "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
      "updatedAt" timestamptz NOT NULL,
      "ipAddress" text,
      "userAgent" text,
      "userId" text NOT NULL REFERENCES "user" ("id") ON DELETE CASCADE
    )
  `
  yield* sql`CREATE INDEX "session_userId_idx" ON "session" ("userId")`

  yield* sql`
    CREATE TABLE "account" (
      "id" text NOT NULL PRIMARY KEY,
      "accountId" text NOT NULL,
      "providerId" text NOT NULL,
      "userId" text NOT NULL REFERENCES "user" ("id") ON DELETE CASCADE,
      "accessToken" text,
      "refreshToken" text,
      "idToken" text,
      "accessTokenExpiresAt" timestamptz,
      "refreshTokenExpiresAt" timestamptz,
      "scope" text,
      "password" text,
      "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
      "updatedAt" timestamptz NOT NULL
    )
  `
  yield* sql`CREATE INDEX "account_userId_idx" ON "account" ("userId")`

  yield* sql`
    CREATE TABLE "verification" (
      "id" text NOT NULL PRIMARY KEY,
      "identifier" text NOT NULL,
      "value" text NOT NULL,
      "expiresAt" timestamptz NOT NULL,
      "createdAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL,
      "updatedAt" timestamptz DEFAULT CURRENT_TIMESTAMP NOT NULL
    )
  `
  yield* sql`CREATE INDEX "verification_identifier_idx" ON "verification" ("identifier")`

  yield* sql`
    CREATE TABLE bikes (
      id uuid PRIMARY KEY,
      user_id text NOT NULL REFERENCES "user" ("id") ON DELETE CASCADE,
      name text NOT NULL,
      brand text,
      model text,
      cc integer,
      odometer_km double precision NOT NULL,
      km_per_liter double precision,
      fuel_price_per_liter jsonb,
      fuel_unit text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `
  yield* sql`CREATE INDEX bikes_user_id_idx ON bikes (user_id)`

  yield* sql`
    CREATE TABLE rides (
      id uuid PRIMARY KEY,
      user_id text NOT NULL REFERENCES "user" ("id") ON DELETE CASCADE,
      bike_id uuid REFERENCES bikes (id) ON DELETE SET NULL,
      title text NOT NULL,
      started_at timestamptz NOT NULL,
      ended_at timestamptz NOT NULL,
      distance_m double precision NOT NULL,
      elapsed_s double precision NOT NULL,
      moving_s double precision NOT NULL,
      stopped_s double precision NOT NULL,
      avg_moving_kmh double precision NOT NULL,
      avg_total_kmh double precision NOT NULL,
      max_kmh double precision NOT NULL,
      elevation_gain_m double precision NOT NULL,
      elevation_loss_m double precision NOT NULL,
      min_alt_m double precision,
      max_alt_m double precision,
      stop_count integer NOT NULL,
      track_encoded text NOT NULL,
      geom geometry(LineString, 4326),
      pauses jsonb NOT NULL DEFAULT '[]',
      crop_from timestamptz,
      crop_to timestamptz,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `
  yield* sql`CREATE INDEX rides_user_started_idx ON rides (user_id, started_at DESC, id DESC)`
  yield* sql`CREATE INDEX rides_bike_id_idx ON rides (bike_id)`
  yield* sql`CREATE INDEX rides_geom_idx ON rides USING gist (geom)`

  yield* sql`
    CREATE TABLE ride_stops (
      ride_id uuid NOT NULL REFERENCES rides (id) ON DELETE CASCADE,
      id uuid NOT NULL,
      started_at timestamptz NOT NULL,
      ended_at timestamptz NOT NULL,
      duration_s double precision NOT NULL,
      lat double precision NOT NULL,
      lon double precision NOT NULL,
      kind text,
      place_name text,
      note text,
      expense jsonb,
      fuel jsonb,
      PRIMARY KEY (ride_id, id)
    )
  `

  yield* sql`
    CREATE TABLE stop_photos (
      id uuid PRIMARY KEY,
      user_id text NOT NULL REFERENCES "user" ("id") ON DELETE CASCADE,
      ride_id uuid NOT NULL,
      stop_id uuid NOT NULL,
      size_bytes integer NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      FOREIGN KEY (ride_id, stop_id) REFERENCES ride_stops (ride_id, id) ON DELETE CASCADE
    )
  `
  yield* sql`CREATE INDEX stop_photos_stop_idx ON stop_photos (ride_id, stop_id)`
  yield* sql`CREATE INDEX stop_photos_user_id_idx ON stop_photos (user_id)`
})
