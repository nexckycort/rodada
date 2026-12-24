import type { GarageData } from '@rodada/contracts'
import { getDb, withWriteTxn } from './db'
import { garageFromRow, type GarageRow } from './rows'

export const listGarage = async (bikeId: string) =>
  (
    await (
      await getDb()
    ).getAllAsync<GarageRow>(
      'SELECT * FROM garage_entries WHERE bike_id = ? AND deleted_at IS NULL',
      bikeId
    )
  )
    .map(garageFromRow)
    .filter((record) => record !== null)

export const saveGarageEntry = async (entry: {
  readonly id: string
  readonly bikeId: string
  readonly data: GarageData
}) => {
  const now = Date.now()
  const odometerKm = 'odometerKm' in entry.data ? entry.data.odometerKm : null
  await withWriteTxn(async (txn) => {
    await txn.runAsync(
      `INSERT INTO garage_entries (id, bike_id, data_json, updated_at) VALUES (?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET bike_id = excluded.bike_id, data_json = excluded.data_json,
         updated_at = excluded.updated_at, deleted_at = NULL`,
      entry.id,
      entry.bikeId,
      JSON.stringify(entry.data),
      now
    )
    if (odometerKm !== null)
      await txn.runAsync(
        'UPDATE bikes SET odometer_km = ?, updated_at = ? WHERE id = ? AND odometer_km < ?',
        odometerKm,
        now,
        entry.bikeId,
        odometerKm
      )
  })
}

export const deleteGarageEntry = async (id: string) => {
  const now = Date.now()
  await withWriteTxn((txn) =>
    txn.runAsync(
      'UPDATE garage_entries SET deleted_at = ?, updated_at = ? WHERE id = ?',
      now,
      now,
      id
    )
  )
}
