import { getDb } from './db'
import {
  bikeFromRow,
  type BikeRow,
  garageFromRow,
  type GarageRow,
} from './rows'

export const LAST_BACKUP_KEY = 'backup.lastFileAt'

export const backupBikes = async () =>
  (
    await (
      await getDb()
    ).getAllAsync<BikeRow>('SELECT * FROM bikes WHERE deleted_at IS NULL')
  ).map((row) => ({ bike: bikeFromRow(row), editedAt: row.updated_at }))

export const backupGarage = async () =>
  (
    await (
      await getDb()
    ).getAllAsync<GarageRow>(
      'SELECT * FROM garage_entries WHERE deleted_at IS NULL'
    )
  )
    .map(garageFromRow)
    .filter((entry) => entry !== null)

export const backupRideIds = async () =>
  (
    await (
      await getDb()
    ).getAllAsync<{ id: string }>(
      "SELECT id FROM rides WHERE status = 'finished' AND deleted_at IS NULL ORDER BY started_at"
    )
  ).map((row) => row.id)

export const hasPhoto = async (id: string) =>
  (await (
    await getDb()
  ).getFirstAsync('SELECT 1 FROM stop_photos WHERE id = ?', id)) !== null
