import type { Bike, Ride, RideVersion, Stop } from '@rodada/contracts'
import { decodeSamples } from '@rodada/core'
import { File } from 'expo-file-system'
import type { SQLiteDatabase } from 'expo-sqlite'
import { previewTrack } from './analysis'
import { upsertBike } from './bikes'
import { getDb, withWriteTxn } from './db'
import { deletePhoto, photosDir } from './files'
import { insertSamples } from './queries'
import type { GarageRecord } from './rows'

type Table = 'bikes' | 'rides' | 'garage_entries'

const hasLocalEdits = async (db: SQLiteDatabase, table: Table, id: string) =>
  (await db.getFirstAsync(
    `SELECT 1 FROM ${table} WHERE id = ? AND (synced_at IS NULL OR synced_at < updated_at)`,
    id
  )) !== null

const hasNewer = async (
  db: SQLiteDatabase,
  table: Table,
  id: string,
  editedAt: number
) =>
  (await db.getFirstAsync(
    `SELECT 1 FROM ${table} WHERE id = ? AND deleted_at IS NULL AND updated_at >= ?`,
    id,
    editedAt
  )) !== null

export type Origin = 'server' | 'backup'

const keepsLocal = (
  db: SQLiteDatabase,
  table: Table,
  id: string,
  editedAt: number,
  origin: Origin
) =>
  origin === 'server'
    ? hasLocalEdits(db, table, id)
    : hasNewer(db, table, id, editedAt)

export const importBike = (
  bike: Bike,
  editedAt = Date.now(),
  origin: Origin = 'server'
) =>
  withWriteTxn(async (txn) => {
    if (await keepsLocal(txn, 'bikes', bike.id, editedAt, origin)) return false
    const now = Date.now()
    await upsertBike(txn, bike, now, origin === 'server' ? now : null)
    return true
  })

export const importGarageEntry = (
  entry: GarageRecord,
  origin: Origin = 'server'
) =>
  withWriteTxn(async (txn) => {
    if (
      await keepsLocal(txn, 'garage_entries', entry.id, entry.editedAt, origin)
    )
      return false
    await txn.runAsync(
      `INSERT OR REPLACE INTO garage_entries (id, bike_id, data_json, updated_at, synced_at)
       VALUES (?, ?, ?, ?, ?)`,
      entry.id,
      entry.bikeId,
      JSON.stringify(entry.data),
      entry.editedAt,
      origin === 'server' ? entry.editedAt : null
    )
    return true
  })

export const forgetRemote = async (
  table: 'bikes' | 'garage_entries',
  id: string
) => {
  await withWriteTxn(async (txn) => {
    if (await hasLocalEdits(txn, table, id)) return
    await txn.runAsync(`DELETE FROM ${table} WHERE id = ?`, id)
  })
}

export const forgetRemoteRide = async (id: string) => {
  const uris = await withWriteTxn(async (txn) => {
    if (await hasLocalEdits(txn, 'rides', id)) return []
    const photos = await txn.getAllAsync<{ uri: string }>(
      'SELECT p.uri FROM stop_photos p JOIN ride_stops s ON s.id = p.stop_id WHERE s.ride_id = ?',
      id
    )
    await txn.runAsync(
      'DELETE FROM stop_photos WHERE stop_id IN (SELECT id FROM ride_stops WHERE ride_id = ?)',
      id
    )
    await clearRide(txn, id)
    await txn.runAsync('DELETE FROM rides WHERE id = ?', id)
    return photos
  })
  uris.forEach((photo) => deletePhoto(photo.uri))
}

const clearRide = async (txn: SQLiteDatabase, id: string) => {
  await txn.runAsync('DELETE FROM ride_stops WHERE ride_id = ?', id)
  await txn.runAsync('DELETE FROM ride_pauses WHERE ride_id = ?', id)
  await txn.runAsync('DELETE FROM ride_samples WHERE ride_id = ?', id)
}

export type RideState = 'edited' | 'current' | 'outdated'

export const rideState = async (
  id: string,
  version: RideVersion
): Promise<RideState> => {
  const row = await (
    await getDb()
  ).getFirstAsync<{ updated_at: number; synced_at: number | null }>(
    'SELECT updated_at, synced_at FROM rides WHERE id = ?',
    id
  )
  if (!row) return 'outdated'
  if (row.synced_at === null || row.synced_at < row.updated_at) return 'edited'
  return row.updated_at === version.editedAt ? 'current' : 'outdated'
}

export type RestoredRide = Omit<Ride, 'updatedAt' | 'stops'> & {
  readonly stops: readonly Omit<Stop, 'photos'>[]
}

export const importRide = (ride: RestoredRide, origin: Origin = 'server') =>
  withWriteTxn(async (txn) => {
    if (await keepsLocal(txn, 'rides', ride.id, ride.editedAt, origin))
      return false
    const samples = decodeSamples(ride.track)
    await clearRide(txn, ride.id)
    await txn.runAsync(
      `INSERT OR REPLACE INTO rides (id, title, bike_id, status, started_at, ended_at, crop_from, crop_to,
         stats_json, preview_json, odometer_applied_km, updated_at, synced_at)
       VALUES (?, ?, ?, 'finished', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ride.id,
      ride.title,
      ride.bikeId,
      ride.startedAt,
      ride.endedAt,
      ride.crop?.from ?? null,
      ride.crop?.to ?? null,
      JSON.stringify(ride.stats),
      JSON.stringify(previewTrack(samples, ride.crop)),
      ride.stats.distanceM / 1000,
      ride.editedAt,
      origin === 'server' ? ride.editedAt : null
    )
    await insertSamples(txn, ride.id, samples)
    await ride.pauses.reduce(
      (previous, pause) =>
        previous.then(async () => {
          await txn.runAsync(
            'INSERT OR IGNORE INTO ride_pauses (ride_id, from_t, to_t) VALUES (?, ?, ?)',
            ride.id,
            pause.from,
            pause.to
          )
        }),
      Promise.resolve()
    )
    await ride.stops.reduce(
      (previous, stop) =>
        previous.then(async () => {
          await txn.runAsync(
            `INSERT OR REPLACE INTO ride_stops (id, ride_id, started_at, ended_at, lat, lon, kind, place_name, note,
               expense_amount, expense_currency, fuel_liters, fuel_total_amount, fuel_total_currency, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            stop.id,
            ride.id,
            stop.startedAt,
            stop.endedAt,
            stop.lat,
            stop.lon,
            stop.kind,
            stop.placeName,
            stop.note,
            stop.expense?.amount ?? null,
            stop.expense?.currency ?? null,
            stop.fuel?.liters ?? null,
            stop.fuel?.total?.amount ?? null,
            stop.fuel?.total?.currency ?? null,
            ride.editedAt
          )
        }),
      Promise.resolve()
    )
    return true
  })

export const photoChanges = async (rideId: string, version: RideVersion) => {
  const db = await getDb()
  const [local, deleted] = await Promise.all([
    db.getAllAsync<{ id: string; uri: string; synced: number }>(
      'SELECT p.id, p.uri, p.synced FROM stop_photos p JOIN ride_stops s ON s.id = p.stop_id WHERE s.ride_id = ?',
      rideId
    ),
    db.getAllAsync<{ id: string }>('SELECT id FROM deleted_photos'),
  ])
  const known = new Set([...local, ...deleted].map((photo) => photo.id))
  const remote = new Set(version.photos.map((photo) => photo.id))
  return {
    missing: version.photos.filter((photo) => !known.has(photo.id)),
    removed: local.filter(
      (photo) => photo.synced === 1 && !remote.has(photo.id)
    ),
  }
}

export const importPhoto = async (
  photo: { readonly id: string; readonly stopId: string },
  write: (file: File) => Promise<void>,
  remoteUrl: string | null
) => {
  const file = new File(photosDir(), `${photo.id}.jpg`)
  await write(file)
  await withWriteTxn((txn) =>
    txn.runAsync(
      'INSERT OR REPLACE INTO stop_photos (id, stop_id, uri, remote_url, synced, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      photo.id,
      photo.stopId,
      file.uri,
      remoteUrl,
      remoteUrl === null ? 0 : 1,
      Date.now()
    )
  )
}

export const forgetRemotePhotos = async (
  photos: readonly { readonly id: string; readonly uri: string }[]
) => {
  await photos.reduce(
    (previous, photo) =>
      previous.then(async () => {
        await withWriteTxn((txn) =>
          txn.runAsync('DELETE FROM stop_photos WHERE id = ?', photo.id)
        )
        deletePhoto(photo.uri)
      }),
    Promise.resolve()
  )
}
