import type { Bike } from '@rodada/core'
import { getDb, withWriteTxn } from './db'
import { deletePhoto, photoFile } from './files'
import {
  bikeFromRow,
  type BikeRow,
  type GarageRecord,
  type GarageRow,
  garageFromRow,
} from './rows'

export const SYNC_USER_KEY = 'sync.userId'

export const LAST_SYNC_KEY = 'sync.lastSyncedAt'

export const SYNC_CURSOR_KEY = 'sync.cursor'

export type UnsyncedRide = {
  readonly id: string
  readonly updatedAt: number
  readonly deletedAt: number | null
  readonly syncedAt: number | null
}

export type UnsyncedBike = {
  readonly bike: Bike
  readonly updatedAt: number
  readonly deletedAt: number | null
  readonly syncedAt: number | null
}

export type UnsyncedEntry = {
  readonly entry: GarageRecord
  readonly deletedAt: number | null
}

export type UnsyncedPhoto = {
  readonly id: string
  readonly stopId: string
  readonly rideId: string
  readonly uri: string
}

export const listUnsyncedRides = async (): Promise<UnsyncedRide[]> =>
  (
    await (
      await getDb()
    ).getAllAsync<{
      id: string
      updated_at: number
      deleted_at: number | null
      synced_at: number | null
    }>(
      "SELECT id, updated_at, deleted_at, synced_at FROM rides WHERE status = 'finished' AND (synced_at IS NULL OR synced_at < updated_at) ORDER BY started_at"
    )
  ).map((row) => ({
    id: row.id,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
    syncedAt: row.synced_at,
  }))

export const markRideSynced = async (id: string, at: number) => {
  await withWriteTxn((txn) =>
    txn.runAsync('UPDATE rides SET synced_at = ? WHERE id = ?', at, id)
  )
}

export const listUnsyncedPhotos = async (): Promise<UnsyncedPhoto[]> =>
  (
    await (
      await getDb()
    ).getAllAsync<{
      id: string
      stop_id: string
      ride_id: string
      uri: string
    }>(
      'SELECT p.id, p.stop_id, s.ride_id, p.uri FROM stop_photos p JOIN ride_stops s ON s.id = p.stop_id WHERE p.synced = 0 ORDER BY p.created_at'
    )
  ).map((row) => ({
    id: row.id,
    stopId: row.stop_id,
    rideId: row.ride_id,
    uri: photoFile(row.uri).uri,
  }))

export const markPhotoSynced = async (id: string, remoteUrl: string) => {
  await withWriteTxn((txn) =>
    txn.runAsync(
      'UPDATE stop_photos SET synced = 1, remote_url = ? WHERE id = ?',
      remoteUrl,
      id
    )
  )
}

export const listUnsyncedBikes = async (): Promise<UnsyncedBike[]> =>
  (
    await (
      await getDb()
    ).getAllAsync<BikeRow>(
      'SELECT * FROM bikes WHERE synced_at IS NULL OR synced_at < updated_at ORDER BY updated_at'
    )
  ).map((row) => ({
    bike: bikeFromRow(row),
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
    syncedAt: row.synced_at,
  }))

export const markBikeSynced = async (id: string, at: number) => {
  await withWriteTxn((txn) =>
    txn.runAsync('UPDATE bikes SET synced_at = ? WHERE id = ?', at, id)
  )
}

export const listUnsyncedGarage = async (): Promise<UnsyncedEntry[]> =>
  (
    await (
      await getDb()
    ).getAllAsync<GarageRow>(
      'SELECT * FROM garage_entries WHERE synced_at IS NULL OR synced_at < updated_at ORDER BY updated_at'
    )
  ).flatMap((row) => {
    const entry = garageFromRow(row)
    return entry === null ? [] : [{ entry, deletedAt: row.deleted_at }]
  })

export const markGarageSynced = async (id: string, at: number) => {
  await withWriteTxn((txn) =>
    txn.runAsync('UPDATE garage_entries SET synced_at = ? WHERE id = ?', at, id)
  )
}

export const listDeletedPhotos = async () =>
  (
    await (
      await getDb()
    ).getAllAsync<{ id: string }>('SELECT id FROM deleted_photos')
  ).map((row) => row.id)

export const forgetDeletedPhoto = async (id: string) => {
  await withWriteTxn((txn) =>
    txn.runAsync('DELETE FROM deleted_photos WHERE id = ?', id)
  )
}

export const dropSyncedData = async () => {
  const photos = await withWriteTxn(async (txn) => {
    await txn.execAsync(`
      CREATE TEMP TABLE leaving AS SELECT id FROM rides WHERE status = 'finished' AND synced_at >= updated_at
        AND NOT EXISTS (
          SELECT 1 FROM stop_photos p JOIN ride_stops s ON s.id = p.stop_id WHERE s.ride_id = rides.id AND p.synced = 0
        )
    `)
    const files = await txn.getAllAsync<{ uri: string }>(
      'SELECT p.uri FROM stop_photos p JOIN ride_stops s ON s.id = p.stop_id WHERE s.ride_id IN (SELECT id FROM leaving)'
    )
    await txn.execAsync(`
      DELETE FROM stop_photos WHERE stop_id IN (SELECT id FROM ride_stops WHERE ride_id IN (SELECT id FROM leaving));
      DELETE FROM ride_stops WHERE ride_id IN (SELECT id FROM leaving);
      DELETE FROM ride_pauses WHERE ride_id IN (SELECT id FROM leaving);
      DELETE FROM ride_samples WHERE ride_id IN (SELECT id FROM leaving);
      DELETE FROM rides WHERE id IN (SELECT id FROM leaving);
      DROP TABLE leaving;
      DELETE FROM garage_entries WHERE synced_at >= updated_at;
      DELETE FROM bikes WHERE synced_at >= updated_at;
      DELETE FROM deleted_photos;
      DELETE FROM app_kv WHERE key IN ('${LAST_SYNC_KEY}', '${SYNC_CURSOR_KEY}');
    `)
    return files
  })
  photos.forEach((photo) => deletePhoto(photo.uri))
}

export const resetSyncState = async () => {
  await withWriteTxn(async (txn) => {
    await txn.runAsync('UPDATE rides SET synced_at = NULL')
    await txn.runAsync('UPDATE bikes SET synced_at = NULL')
    await txn.runAsync('UPDATE stop_photos SET synced = 0, remote_url = NULL')
    await txn.runAsync('UPDATE garage_entries SET synced_at = NULL')
    await txn.runAsync('DELETE FROM deleted_photos')
    await txn.runAsync(
      'DELETE FROM app_kv WHERE key IN (?, ?)',
      LAST_SYNC_KEY,
      SYNC_CURSOR_KEY
    )
  })
}
