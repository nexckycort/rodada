import type { StopPhoto } from '@rodada/core'
import { randomUUID } from 'expo-crypto'
import { File } from 'expo-file-system'
import type { SQLiteDatabase } from 'expo-sqlite'
import { getDb, withWriteTxn } from './db'
import { deleteFile, photosDir } from './files'
import { type StopPatch, stopPatchColumns } from './rows'

export type { StopPatch } from './rows'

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
  const photo = await db.getFirstAsync<{ uri: string; stop_id: string }>(
    'SELECT uri, stop_id FROM stop_photos WHERE id = ?',
    photoId
  )
  if (!photo) return
  const now = Date.now()
  await withWriteTxn(async (txn) => {
    await txn.runAsync('DELETE FROM stop_photos WHERE id = ?', photoId)
    await touchStopRide(txn, photo.stop_id, now)
  })
  deleteFile(photo.uri)
}

const touchStopRide = (db: SQLiteDatabase, stopId: string, now: number) =>
  db.runAsync(
    'UPDATE rides SET updated_at = ? WHERE id = (SELECT ride_id FROM ride_stops WHERE id = ?)',
    now,
    stopId
  )
