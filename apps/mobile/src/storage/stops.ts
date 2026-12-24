import type { GpsSample, StopPhoto } from '@rodada/core'
import { randomUUID } from 'expo-crypto'
import { File } from 'expo-file-system'
import type { SQLiteDatabase } from 'expo-sqlite'
import { reanalyzeInTxn } from './analysis'
import { getDb, withWriteTxn } from './db'
import { deletePhoto, photosDir } from './files'
import { type StopPatch, stopPatchColumns } from './rows'

export type { StopPatch } from './rows'

export const prepareRecordingStop = (rideId: string, sample: GpsSample) =>
  withWriteTxn(async (txn) => {
    const ride = await txn.getFirstAsync<{ status: string }>(
      'SELECT status FROM rides WHERE id = ? AND deleted_at IS NULL',
      rideId
    )
    if (ride?.status !== 'recording') throw new Error('No active ride')
    await reanalyzeInTxn(txn, rideId)
    const stop = await txn.getFirstAsync<{ id: string }>(
      `SELECT id FROM ride_stops WHERE ride_id = ? AND started_at <= ? AND ended_at >= ?
       ORDER BY started_at DESC LIMIT 1`,
      rideId,
      sample.t,
      sample.t
    )
    if (stop) return stop.id
    const id = randomUUID()
    const now = Date.now()
    await txn.runAsync(
      `INSERT INTO ride_stops (id, ride_id, started_at, ended_at, lat, lon, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      id,
      rideId,
      sample.t,
      now,
      sample.lat,
      sample.lon,
      now
    )
    return id
  })

export const updateStop = async (id: string, patch: StopPatch) => {
  const columns = Object.entries(stopPatchColumns(patch))
  if (columns.length === 0) return
  const now = Date.now()
  await withWriteTxn(async (txn) => {
    await txn.runAsync(
      `UPDATE ride_stops SET ${columns.map(([column]) => `${column} = ?`).join(', ')}, updated_at = ? WHERE id = ?`,
      [...columns.map(([, value]) => value), now, id]
    )
    await touchStopRide(txn, id, now)
  })
}

export const addStopPhoto = async (
  stopId: string,
  sourceUri: string
): Promise<StopPhoto> => {
  const id = randomUUID()
  const source = new File(sourceUri)
  const target = new File(photosDir(), `${id}${source.extension || '.jpg'}`)
  await source.copy(target)
  const now = Date.now()
  await withWriteTxn(async (txn) => {
    await txn.runAsync(
      'INSERT INTO stop_photos (id, stop_id, uri, remote_url, synced, created_at) VALUES (?, ?, ?, NULL, 0, ?)',
      id,
      stopId,
      target.uri,
      now
    )
    await touchStopRide(txn, stopId, now)
  })
  return { id, uri: target.uri, remoteUrl: null }
}

export const removeStopPhoto = async (photoId: string) => {
  const db = await getDb()
  const photo = await db.getFirstAsync<{
    uri: string
    stop_id: string
    synced: number
  }>('SELECT uri, stop_id, synced FROM stop_photos WHERE id = ?', photoId)
  if (!photo) return
  const now = Date.now()
  await withWriteTxn(async (txn) => {
    await txn.runAsync('DELETE FROM stop_photos WHERE id = ?', photoId)
    if (photo.synced === 1)
      await txn.runAsync(
        'INSERT OR IGNORE INTO deleted_photos (id) VALUES (?)',
        photoId
      )
    await touchStopRide(txn, photo.stop_id, now)
  })
  deletePhoto(photo.uri)
}

const touchStopRide = (db: SQLiteDatabase, stopId: string, now: number) =>
  db.runAsync(
    'UPDATE rides SET updated_at = ? WHERE id = (SELECT ride_id FROM ride_stops WHERE id = ?)',
    now,
    stopId
  )
