import type { GpsSample } from '@rodada/core'
import type { SQLiteDatabase } from 'expo-sqlite'
import { photoFile } from './files'
import {
  type PauseRow,
  type PhotoRow,
  pauseFromRow,
  photoFromRow,
  type RideRow,
  type SampleRow,
  sampleFromRow,
  sampleParams,
  type StopRow,
  stopFromRow,
} from './rows'

const SAMPLE_CHUNK = 500

export const findRide = (db: SQLiteDatabase, id: string) =>
  db.getFirstAsync<RideRow>(
    'SELECT * FROM rides WHERE id = ? AND deleted_at IS NULL',
    id
  )

export const loadSamples = async (db: SQLiteDatabase, rideId: string) =>
  (
    await db.getAllAsync<SampleRow>(
      'SELECT t, lat, lon, alt, accuracy, speed, heading FROM ride_samples WHERE ride_id = ? ORDER BY t',
      rideId
    )
  ).map(sampleFromRow)

export const loadSamplesAfter = async (
  db: SQLiteDatabase,
  rideId: string,
  after: number
) =>
  (
    await db.getAllAsync<SampleRow>(
      'SELECT t, lat, lon, alt, accuracy, speed, heading FROM ride_samples WHERE ride_id = ? AND t > ? ORDER BY t',
      rideId,
      after
    )
  ).map(sampleFromRow)

export const loadPauses = async (
  db: SQLiteDatabase,
  rideId: string,
  now: number
) =>
  (
    await db.getAllAsync<PauseRow>(
      'SELECT from_t, to_t FROM ride_pauses WHERE ride_id = ? ORDER BY from_t',
      rideId
    )
  ).map((row) => pauseFromRow(row, now))

export const loadStops = async (db: SQLiteDatabase, rideId: string) => {
  const [stops, photos] = await Promise.all([
    db.getAllAsync<StopRow>(
      'SELECT * FROM ride_stops WHERE ride_id = ? ORDER BY started_at',
      rideId
    ),
    db.getAllAsync<PhotoRow>(
      'SELECT p.* FROM stop_photos p JOIN ride_stops s ON s.id = p.stop_id WHERE s.ride_id = ? ORDER BY p.created_at',
      rideId
    ),
  ])
  return stops.map((row) =>
    stopFromRow(
      row,
      photos
        .filter((photo) => photo.stop_id === row.id)
        .map((photo) =>
          photoFromRow({ ...photo, uri: photoFile(photo.uri).uri })
        )
    )
  )
}

export const insertSamples = (
  db: SQLiteDatabase,
  rideId: string,
  samples: readonly GpsSample[]
) =>
  Array.from({ length: Math.ceil(samples.length / SAMPLE_CHUNK) }, (_, i) =>
    samples.slice(i * SAMPLE_CHUNK, (i + 1) * SAMPLE_CHUNK)
  ).reduce(
    (previous, chunk) =>
      previous.then(async () => {
        await db.runAsync(
          `INSERT OR IGNORE INTO ride_samples (ride_id, t, lat, lon, alt, accuracy, speed, heading) VALUES ${chunk.map(() => '(?, ?, ?, ?, ?, ?, ?, ?)').join(', ')}`,
          chunk.flatMap((sample) => sampleParams(rideId, sample))
        )
      }),
    Promise.resolve()
  )

export const touchRide = (db: SQLiteDatabase, rideId: string, now: number) =>
  db.runAsync('UPDATE rides SET updated_at = ? WHERE id = ?', now, rideId)
