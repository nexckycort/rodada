import type { GpsSample } from '@rodada/core'
import type { SQLiteDatabase } from 'expo-sqlite'
import { reanalyzeRide, repairFinishedRides } from './analysis'
import { ACTIVE_RIDE_KEY, getDb, withWriteTxn } from './db'
import {
  findRide,
  insertSamples,
  loadPauses,
  loadSamples,
  loadSamplesAfter,
} from './queries'

export class RideAlreadyRecordingError extends Error {
  constructor() {
    super('A ride is already recording')
    this.name = 'RideAlreadyRecordingError'
  }
}

export const createRide = (
  id: string,
  startedAt: number,
  bikeId: string | null
) =>
  withWriteTxn(async (txn) => {
    const recording = await txn.getFirstAsync<{ id: string }>(
      "SELECT id FROM rides WHERE status = 'recording' AND deleted_at IS NULL LIMIT 1"
    )
    if (recording) throw new RideAlreadyRecordingError()
    await txn.runAsync(
      "INSERT INTO rides (id, bike_id, status, started_at, updated_at) VALUES (?, ?, 'recording', ?, ?)",
      id,
      bikeId,
      startedAt,
      startedAt
    )
    await txn.runAsync(
      'INSERT INTO app_kv (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value',
      ACTIVE_RIDE_KEY,
      id
    )
  })

const recordingRideId = async (db: SQLiteDatabase) =>
  (
    await db.getFirstAsync<{ id: string }>(
      `SELECT r.id FROM app_kv k JOIN rides r ON r.id = k.value
       WHERE k.key = ? AND r.status = 'recording' AND r.deleted_at IS NULL`,
      ACTIVE_RIDE_KEY
    )
  )?.id ?? null

export const appendToActiveRide = (samples: readonly GpsSample[]) =>
  withWriteTxn(async (txn) => {
    const rideId = await recordingRideId(txn)
    if (rideId !== null && samples.length > 0)
      await insertSamples(txn, rideId, samples)
    return rideId
  })

export const loadActiveRide = async () => {
  const db = await getDb()
  const rideId = await recordingRideId(db)
  if (rideId === null) return null
  const ride = await findRide(db, rideId)
  if (!ride) return null
  return {
    id: ride.id,
    startedAt: ride.started_at,
    samples: await loadSamples(db, rideId),
    pauses: await loadPauses(db, rideId, Date.now()),
    openPause:
      (
        await db.getFirstAsync<{ from_t: number }>(
          'SELECT from_t FROM ride_pauses WHERE ride_id = ? AND to_t IS NULL',
          rideId
        )
      )?.from_t ?? null,
  }
}

export const samplesAfter = async (rideId: string, after: number) =>
  loadSamplesAfter(await getDb(), rideId, after)

export const openPause = (rideId: string, at: number) =>
  withWriteTxn(async (txn) => {
    await txn.runAsync(
      'INSERT OR IGNORE INTO ride_pauses (ride_id, from_t, to_t) VALUES (?, ?, NULL)',
      rideId,
      at
    )
  })

export const closePause = (rideId: string, at: number) =>
  withWriteTxn(async (txn) => {
    await txn.runAsync(
      'UPDATE ride_pauses SET to_t = ? WHERE ride_id = ? AND to_t IS NULL',
      at,
      rideId
    )
  })

export const isRideFinished = async (rideId: string) =>
  (await findRide(await getDb(), rideId))?.status === 'finished'

export const finishRide = async (rideId: string, endedAt: number) => {
  await withWriteTxn((txn) => closeRide(txn, rideId, endedAt))
  await reanalyzeRide(rideId).catch(() => null)
}

const closeRide = async (
  txn: SQLiteDatabase,
  rideId: string,
  endedAt: number
) => {
  await txn.runAsync(
    'UPDATE ride_pauses SET to_t = ? WHERE ride_id = ? AND to_t IS NULL',
    endedAt,
    rideId
  )
  await txn.runAsync(
    "UPDATE rides SET status = 'finished', ended_at = ?, updated_at = ? WHERE id = ? AND status = 'recording'",
    endedAt,
    endedAt,
    rideId
  )
  await txn.runAsync(
    'DELETE FROM app_kv WHERE key = ? AND value = ?',
    ACTIVE_RIDE_KEY,
    rideId
  )
}

export const discardRide = (rideId: string) =>
  withWriteTxn((txn) => deleteRecording(txn, rideId))

const deleteRecording = async (txn: SQLiteDatabase, rideId: string) => {
  await txn.runAsync('DELETE FROM ride_samples WHERE ride_id = ?', rideId)
  await txn.runAsync('DELETE FROM ride_pauses WHERE ride_id = ?', rideId)
  await txn.runAsync('DELETE FROM rides WHERE id = ?', rideId)
  await txn.runAsync(
    'DELETE FROM app_kv WHERE key = ? AND value = ?',
    ACTIVE_RIDE_KEY,
    rideId
  )
}

export const repairRecordings = async () => {
  await withWriteTxn(async (txn) => {
    const active = await recordingRideId(txn)
    if (active === null)
      await txn.runAsync('DELETE FROM app_kv WHERE key = ?', ACTIVE_RIDE_KEY)
    const orphans = await txn.getAllAsync<{
      id: string
      started_at: number
      last_t: number | null
    }>(
      `SELECT r.id, r.started_at, (SELECT MAX(t) FROM ride_samples s WHERE s.ride_id = r.id) AS last_t
       FROM rides r WHERE r.status = 'recording' AND r.deleted_at IS NULL AND r.id IS NOT ?`,
      active
    )
    await orphans.reduce(
      (previous, orphan) =>
        previous.then(() =>
          orphan.last_t === null
            ? deleteRecording(txn, orphan.id)
            : closeRide(txn, orphan.id, orphan.last_t)
        ),
      Promise.resolve()
    )
  })
  await repairFinishedRides()
}
