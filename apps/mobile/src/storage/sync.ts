import type { Bike } from '@rodada/core'
import { getDb, withWriteTxn } from './db'

export const SYNC_USER_KEY = 'sync.userId'

export const LAST_SYNC_KEY = 'sync.lastSyncedAt'
import { bikeFromRow, type BikeRow } from './rows'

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
    uri: row.uri,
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

export const resetSyncState = async () => {
  await withWriteTxn(async (txn) => {
    await txn.runAsync('UPDATE rides SET synced_at = NULL')
    await txn.runAsync('UPDATE bikes SET synced_at = NULL')
    await txn.runAsync('UPDATE stop_photos SET synced = 0, remote_url = NULL')
    await txn.runAsync('DELETE FROM app_kv WHERE key = ?', LAST_SYNC_KEY)
  })
}
