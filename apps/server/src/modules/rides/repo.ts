import {
  Interval,
  RideStats,
  RideSummary,
  Stop,
  type RideInput,
  type TotalsQuery,
  RideTotals,
} from '@rodada/contracts'
import { Array, Context, Effect, Layer, Option, Schema, String } from 'effect'
import { SqlClient, SqlSchema, type Statement } from 'effect/sql'
import { internalErrors } from '../../infrastructure/db/unexpected.ts'
import { excludedSet } from '../../infrastructure/db/upsert.ts'
import { ErrorCapture } from '../../infrastructure/http/errors.ts'
import { trackLineWkt } from './track.ts'

const STAT_COLUMNS = Object.keys(RideStats.fields)

const RIDE_COLUMNS = [
  'bikeId',
  'title',
  'startedAt',
  'endedAt',
  'editedAt',
  ...STAT_COLUMNS,
  'trackEncoded',
  'pauses',
  'cropFrom',
  'cropTo',
]

const STOP_COLUMNS = [
  'startedAt',
  'endedAt',
  'durationS',
  'lat',
  'lon',
  'kind',
  'placeName',
  'note',
  'expense',
  'fuel',
]

const RideDetail = Schema.Struct({
  ...RideSummary.fields,
  track: Schema.String,
  pauses: Schema.Array(Interval),
  crop: Schema.NullOr(Interval),
})

const GEOM_TOLERANCE_DEG = 0.00005

const PhotoId = Schema.Struct({ id: Schema.String })

export interface RidePosition {
  readonly startedAt: number
  readonly id: string
}

const json = (value: unknown) => (value === null ? null : JSON.stringify(value))

export class RidesRepo extends Context.Service<RidesRepo>()(
  '@rodada/server/modules/rides/RidesRepo',
  {
    make: Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient
      const unexpected = internalErrors(yield* ErrorCapture)

      const summaryColumns = sql.literal(`
        id, title, bike_id,
        epoch_ms(started_at) AS started_at,
        epoch_ms(ended_at) AS ended_at,
        epoch_ms(edited_at) AS edited_at,
        epoch_ms(updated_at) AS updated_at,
        json_build_object(${STAT_COLUMNS.map((c) => `'${c}', ${String.camelToSnake(c)}`).join(', ')}) AS stats
      `)

      const photoIds = (where: Statement.Fragment) =>
        SqlSchema.findAll({
          Request: Schema.Void,
          Result: PhotoId,
          execute: () => sql`SELECT p.id FROM stop_photos p WHERE ${where}`,
        })(undefined)

      const ownedBike = (userId: string, bikeId: string | null) =>
        bikeId === null
          ? Effect.succeed(null)
          : SqlSchema.findOneOption({
              Request: Schema.Void,
              Result: PhotoId,
              execute: () =>
                sql`SELECT id FROM bikes WHERE id = ${bikeId} AND user_id = ${userId}`,
            })(undefined).pipe(
              Effect.map((bike) =>
                Option.getOrNull(Option.map(bike, (b) => b.id))
              )
            )

      return {
        list: Effect.fn('RidesRepo.list')(function* (
          userId: string,
          after: Option.Option<RidePosition>,
          limit: number
        ) {
          return yield* SqlSchema.findAll({
            Request: Schema.Void,
            Result: RideSummary,
            execute: () => sql`
              SELECT ${summaryColumns} FROM rides
              WHERE user_id = ${userId}
              ${Option.match(after, {
                onNone: () => sql``,
                onSome: (position) =>
                  sql`AND (started_at, id) < (${new Date(position.startedAt)}, ${position.id}::uuid)`,
              })}
              ORDER BY started_at DESC, id DESC
              LIMIT ${limit}
            `,
          })(undefined)
        }, unexpected),

        find: Effect.fn('RidesRepo.find')(function* (
          userId: string,
          id: string
        ) {
          const ride = yield* SqlSchema.findOneOption({
            Request: Schema.Void,
            Result: RideDetail,
            execute: () => sql`
              SELECT ${summaryColumns},
                track_encoded AS track,
                pauses,
                CASE WHEN crop_from IS NULL THEN NULL ELSE json_build_object(
                  'from', epoch_ms(crop_from), 'to', epoch_ms(crop_to)
                ) END AS crop
              FROM rides WHERE id = ${id} AND user_id = ${userId}
            `,
          })(undefined)
          if (Option.isNone(ride)) return Option.none()
          const stops = yield* SqlSchema.findAll({
            Request: Schema.Void,
            Result: Stop,
            execute: () => sql`
              SELECT s.id,
                epoch_ms(s.started_at) AS started_at,
                epoch_ms(s.ended_at) AS ended_at,
                s.duration_s, s.lat, s.lon, s.kind, s.place_name, s.note,
                s.expense, s.fuel,
                COALESCE(
                  json_agg(
                    json_build_object('id', p.id, 'url', '/api/photos/' || p.id)
                    ORDER BY p.created_at, p.id
                  ) FILTER (WHERE p.id IS NOT NULL),
                  '[]'
                ) AS photos
              FROM ride_stops s
              LEFT JOIN stop_photos p ON p.ride_id = s.ride_id AND p.stop_id = s.id
              WHERE s.ride_id = ${id}
              GROUP BY s.ride_id, s.id
              ORDER BY s.started_at, s.id
            `,
          })(undefined)
          return Option.some({ ...ride.value, stops })
        }, unexpected),

        upsert: Effect.fn('RidesRepo.upsert')(function* (
          userId: string,
          id: string,
          input: RideInput
        ) {
          const bikeId = yield* ownedBike(userId, input.bikeId)
          const stopIds = input.stops.map((stop) => stop.id)
          return yield* sql.withTransaction(
            Effect.gen(function* () {
              const saved = yield* sql`
                INSERT INTO rides ${sql.insert({
                  id,
                  userId,
                  bikeId,
                  title: input.title,
                  startedAt: new Date(input.startedAt),
                  endedAt: new Date(input.endedAt),
                  editedAt: new Date(input.editedAt),
                  ...input.stats,
                  trackEncoded: input.track,
                  pauses: JSON.stringify(input.pauses),
                  cropFrom: input.crop && new Date(input.crop.from),
                  cropTo: input.crop && new Date(input.crop.to),
                })}
                ON CONFLICT (id) DO UPDATE
                SET ${excludedSet(sql, RIDE_COLUMNS)}, updated_at = now()
                WHERE rides.user_id = EXCLUDED.user_id
                RETURNING id
              `
              if (saved.length === 0) return Option.none()
              yield* sql`
                UPDATE rides SET geom = ST_SimplifyPreserveTopology(
                  ST_GeomFromText(${trackLineWkt(input.track)}, 4326),
                  ${GEOM_TOLERANCE_DEG}
                )
                WHERE id = ${id}
              `
              const removed = yield* photoIds(
                sql`p.ride_id = ${id} AND p.stop_id <> ALL(${stopIds}::uuid[])`
              )
              yield* sql`
                DELETE FROM ride_stops
                WHERE ride_id = ${id} AND id <> ALL(${stopIds}::uuid[])
              `
              const stopRows = input.stops.map((stop) => ({
                ...stop,
                rideId: id,
                startedAt: new Date(stop.startedAt),
                endedAt: new Date(stop.endedAt),
                expense: json(stop.expense),
                fuel: json(stop.fuel),
              }))
              if (Array.isArrayNonEmpty(stopRows)) {
                yield* sql`
                  INSERT INTO ride_stops ${sql.insert(stopRows)}
                  ON CONFLICT (ride_id, id) DO UPDATE
                  SET ${excludedSet(sql, STOP_COLUMNS)}
                `
              }
              return Option.some(removed.map((photo) => photo.id))
            })
          )
        }, unexpected),

        remove: Effect.fn('RidesRepo.remove')(function* (
          userId: string,
          id: string
        ) {
          return yield* sql.withTransaction(
            Effect.gen(function* () {
              const removed = yield* photoIds(
                sql`p.ride_id = ${id} AND p.user_id = ${userId}`
              )
              const deleted = yield* sql`
                DELETE FROM rides WHERE id = ${id} AND user_id = ${userId}
                RETURNING id
              `
              return deleted.length === 0
                ? Option.none()
                : Option.some(removed.map((photo) => photo.id))
            })
          )
        }, unexpected),

        totals: Effect.fn('RidesRepo.totals')(function* (
          userId: string,
          query: TotalsQuery
        ) {
          const since =
            query.range === 'all'
              ? sql`NULL::timestamptz`
              : sql`date_trunc(${query.range}, now() AT TIME ZONE tz.name) AT TIME ZONE tz.name`
          return yield* SqlSchema.findOne({
            Request: Schema.Void,
            Result: RideTotals,
            execute: () => sql`
              WITH tz AS (
                SELECT COALESCE(
                  (SELECT name FROM pg_timezone_names WHERE name = ${query.timeZone ?? 'UTC'}),
                  'UTC'
                ) AS name
              ),
              bounds AS (SELECT ${since} AS since FROM tz)
              SELECT ${query.range}::text AS range,
                epoch_ms(b.since) AS since,
                count(r.id)::int AS ride_count,
                COALESCE(sum(r.distance_m), 0) AS distance_m,
                COALESCE(sum(r.elapsed_s), 0) AS elapsed_s,
                COALESCE(sum(r.moving_s), 0) AS moving_s,
                COALESCE(sum(r.elevation_gain_m), 0) AS elevation_gain_m,
                COALESCE(max(r.max_kmh), 0) AS max_kmh
              FROM bounds b
              LEFT JOIN rides r ON r.user_id = ${userId}
                AND (b.since IS NULL OR r.started_at >= b.since)
              GROUP BY b.since
            `,
          })(undefined)
        }, unexpected),
      }
    }),
  }
) {
  static readonly layer = Layer.effect(RidesRepo, RidesRepo.make)
}
