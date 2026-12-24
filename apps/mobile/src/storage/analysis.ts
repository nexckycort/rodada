import {
  analyzeRide,
  cropSamples,
  dropStaleStart,
  type GpsSample,
  type PauseInterval,
  simplify,
  toGpx,
} from '@rodada/core'
import { randomUUID } from 'expo-crypto'
import type { SQLiteDatabase } from 'expo-sqlite'
import { getDb, withWriteTxn } from './db'
import { odometerDeltaKm } from './odometer'
import { findRide, loadPauses, loadSamples } from './queries'
import { cropFromRow, stopFromRow, type StopRow } from './rows'
import { insideCrop, planStops } from './stop-matching'

const PREVIEW_TOLERANCE_M = 25

export const analyze = (
  samples: readonly GpsSample[],
  pauses: readonly PauseInterval[],
  crop: PauseInterval | null
) => analyzeRide(samples, { pauses, crop })

export const previewTrack = (
  samples: readonly GpsSample[],
  crop: PauseInterval | null
) =>
  simplify(
    dropStaleStart(samples)
      .filter(
        (sample) =>
          crop === null || (sample.t >= crop.from && sample.t <= crop.to)
      )
      .map((sample) => ({ lat: sample.lat, lon: sample.lon })),
    PREVIEW_TOLERANCE_M
  )

export const reanalyzeRide = (rideId: string) =>
  withWriteTxn((txn) => reanalyzeInTxn(txn, rideId))

export const repairFinishedRides = async () => {
  const pending = await (
    await getDb()
  ).getAllAsync<{ id: string }>(
    "SELECT id FROM rides WHERE status = 'finished' AND deleted_at IS NULL AND (stats_json IS NULL OR odometer_applied_km IS NULL)"
  )
  await pending.reduce(
    (previous, ride) =>
      previous.then(() => reanalyzeRide(ride.id).then(() => undefined)),
    Promise.resolve()
  )
}

export const reanalyzeInTxn = async (txn: SQLiteDatabase, rideId: string) => {
  const ride = await findRide(txn, rideId)
  if (!ride) return null
  const now = Date.now()
  const crop = cropFromRow(ride)
  const samples = await loadSamples(txn, rideId)
  const analysis = analyze(samples, await loadPauses(txn, rideId, now), crop)
  const plan = planStops(
    analysis.stops,
    (await loadStoredStops(txn, rideId)).map((row) => ({
      id: row.id,
      startedAt: row.started_at,
      endedAt: row.ended_at,
      labeled: isLabeled(row),
    })),
    randomUUID
  )
  const preview = previewTrack(samples, crop)
  const odometerKm = odometerDeltaKm(
    {
      status: ride.status,
      odometerAppliedKm: ride.odometer_applied_km,
      deletedAt: ride.deleted_at,
    },
    analysis.stats.distanceM
  )
  if (odometerKm > 0)
    await txn.runAsync(
      'UPDATE bikes SET odometer_km = odometer_km + ?, updated_at = ? WHERE id = ?',
      odometerKm,
      now,
      ride.bike_id
    )
  await plan.deletes.reduce(
    (previous, id) =>
      previous.then(async () => {
        await txn.runAsync(
          `DELETE FROM ride_stops WHERE id = ? AND kind IS NULL AND place_name IS NULL AND note IS NULL
             AND expense_amount IS NULL AND fuel_liters IS NULL
             AND NOT EXISTS (SELECT 1 FROM stop_photos p WHERE p.stop_id = ride_stops.id)`,
          id
        )
      }),
    Promise.resolve()
  )
  await plan.upserts.reduce(
    (previous, entry) =>
      previous.then(async () => {
        await txn.runAsync(
          `INSERT INTO ride_stops (id, ride_id, started_at, ended_at, lat, lon, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT (id) DO UPDATE SET started_at = excluded.started_at, ended_at = excluded.ended_at,
             lat = excluded.lat, lon = excluded.lon, updated_at = excluded.updated_at`,
          entry.id,
          rideId,
          entry.stop.startedAt,
          entry.stop.endedAt,
          entry.stop.lat,
          entry.stop.lon,
          now
        )
      }),
    Promise.resolve()
  )
  const stats = {
    ...analysis.stats,
    stopCount: (await loadStoredStops(txn, rideId)).filter((row) =>
      insideCrop({ startedAt: row.started_at, endedAt: row.ended_at }, crop)
    ).length,
  }
  await txn.runAsync(
    `UPDATE rides SET stats_json = ?, preview_json = ?, updated_at = ?,
       odometer_applied_km = CASE WHEN status = 'finished' THEN COALESCE(odometer_applied_km, ?) ELSE odometer_applied_km END
     WHERE id = ?`,
    JSON.stringify(stats),
    JSON.stringify(preview),
    now,
    odometerKm,
    rideId
  )
  return { ...analysis, stats }
}

type StoredStopRow = StopRow & { photo_count: number }

export const buildGpx = async (
  rideId: string
): Promise<{ readonly name: string; readonly gpx: string } | null> => {
  const db = await getDb()
  const ride = await findRide(db, rideId)
  if (ride === null) return null
  const [samples, rows] = await Promise.all([
    loadSamples(db, rideId),
    loadStoredStops(db, rideId),
  ])
  const name = ride.title ?? 'Rodada'
  const crop = cropFromRow(ride)
  return {
    name,
    gpx: toGpx({
      name,
      samples: dropStaleStart(crop ? cropSamples(samples, crop) : samples),
      stops: rows
        .map((row) => stopFromRow(row, []))
        .filter((stop) => insideCrop(stop, crop)),
    }),
  }
}

const loadStoredStops = (db: SQLiteDatabase, rideId: string) =>
  db.getAllAsync<StoredStopRow>(
    'SELECT s.*, (SELECT COUNT(*) FROM stop_photos p WHERE p.stop_id = s.id) AS photo_count FROM ride_stops s WHERE s.ride_id = ?',
    rideId
  )

const isLabeled = (row: StoredStopRow) =>
  row.kind !== null ||
  row.place_name !== null ||
  row.note !== null ||
  row.expense_amount !== null ||
  row.fuel_liters !== null ||
  row.photo_count > 0
