import { ACTIVE_RIDE_KEY, withWriteTxn } from './db'
import { findRide } from './queries'
import { RideAlreadyRecordingError } from './recording'

export const reopenRide = (rideId: string, now: number) =>
  withWriteTxn(async (txn) => {
    const recording = await txn.getFirstAsync<{ id: string }>(
      "SELECT id FROM rides WHERE status = 'recording' AND deleted_at IS NULL LIMIT 1"
    )
    if (recording) throw new RideAlreadyRecordingError()
    const ride = await findRide(txn, rideId)
    if (ride?.status !== 'finished' || ride.deleted_at !== null) return false
    if (ride.odometer_applied_km !== null && ride.bike_id !== null)
      await txn.runAsync(
        'UPDATE bikes SET odometer_km = MAX(0, odometer_km - ?), updated_at = ? WHERE id = ?',
        ride.odometer_applied_km,
        now,
        ride.bike_id
      )
    if (ride.ended_at !== null)
      await txn.runAsync(
        'INSERT OR REPLACE INTO ride_pauses (ride_id, from_t, to_t) VALUES (?, ?, ?)',
        rideId,
        ride.ended_at,
        now
      )
    await txn.runAsync(
      `UPDATE rides SET status = 'recording', ended_at = NULL, crop_from = NULL, crop_to = NULL,
         odometer_applied_km = NULL, updated_at = ? WHERE id = ?`,
      now,
      rideId
    )
    await txn.runAsync(
      'INSERT INTO app_kv (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value',
      ACTIVE_RIDE_KEY,
      rideId
    )
    return true
  })
