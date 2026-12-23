import type { MaintenanceRecord } from '@rodada/contracts'
import { getDb, withWriteTxn } from './db'
import { type MaintenanceRow, maintenanceFromRow } from './rows'

export const listMaintenance = async (
  bikeId: string
): Promise<MaintenanceRecord[]> =>
  (
    await (
      await getDb()
    ).getAllAsync<MaintenanceRow>(
      'SELECT * FROM bike_maintenance WHERE bike_id = ? ORDER BY performed_at DESC, created_at DESC',
      bikeId
    )
  ).map(maintenanceFromRow)

export const saveMaintenance = async (record: MaintenanceRecord) => {
  await withWriteTxn((txn) =>
    txn.runAsync(
      `INSERT INTO bike_maintenance (id, bike_id, kind, performed_at, odometer_km, note, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET kind = excluded.kind, performed_at = excluded.performed_at,
         odometer_km = excluded.odometer_km, note = excluded.note`,
      record.id,
      record.bikeId,
      record.kind,
      record.performedAt,
      record.odometerKm,
      record.note,
      record.createdAt
    )
  )
}

export const deleteMaintenance = async (id: string) => {
  await withWriteTxn((txn) =>
    txn.runAsync('DELETE FROM bike_maintenance WHERE id = ?', id)
  )
}
