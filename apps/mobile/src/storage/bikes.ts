import type { Bike } from '@rodada/core'
import type { SQLiteDatabase } from 'expo-sqlite'
import { getDb, withWriteTxn } from './db'
import { bikeFromRow, bikeParams, type BikeRow } from './rows'

export const listBikes = async (): Promise<Bike[]> =>
  (
    await (
      await getDb()
    ).getAllAsync<BikeRow>(
      'SELECT * FROM bikes WHERE deleted_at IS NULL ORDER BY active DESC, name'
    )
  ).map(bikeFromRow)

export const getActiveBike = async (): Promise<Bike | null> => {
  const row = await (
    await getDb()
  ).getFirstAsync<BikeRow>(
    'SELECT * FROM bikes WHERE deleted_at IS NULL ORDER BY active DESC, updated_at DESC LIMIT 1'
  )
  return row ? bikeFromRow(row) : null
}

export const saveBike = (bike: Bike) =>
  withWriteTxn((txn) => upsertBike(txn, bike, Date.now(), null))

export const upsertBike = async (
  txn: SQLiteDatabase,
  bike: Bike,
  updatedAt: number,
  syncedAt: number | null
) => {
  await txn.runAsync(
    `INSERT INTO bikes (id, name, brand, model, cc, odometer_km, km_per_liter, fuel_price_amount, fuel_price_currency, fuel_unit,
         plate, year, tank_liters, active, updated_at, synced_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOT EXISTS (SELECT 1 FROM bikes WHERE active = 1 AND deleted_at IS NULL), ?, ?)
       ON CONFLICT (id) DO UPDATE SET name = excluded.name, brand = excluded.brand, model = excluded.model, cc = excluded.cc,
         odometer_km = excluded.odometer_km, km_per_liter = excluded.km_per_liter, fuel_price_amount = excluded.fuel_price_amount,
         fuel_price_currency = excluded.fuel_price_currency, fuel_unit = excluded.fuel_unit, plate = excluded.plate, year = excluded.year,
         tank_liters = excluded.tank_liters, updated_at = excluded.updated_at, synced_at = COALESCE(excluded.synced_at, synced_at), deleted_at = NULL`,
    [...bikeParams(bike), updatedAt, syncedAt]
  )
}

export const setActiveBike = async (id: string) => {
  const now = Date.now()
  await withWriteTxn(async (txn) => {
    await txn.runAsync(
      'UPDATE bikes SET active = (id = ?), updated_at = ? WHERE active <> (id = ?)',
      id,
      now,
      id
    )
  })
}

export const setOdometer = async (id: string, odometerKm: number) => {
  await withWriteTxn((txn) =>
    txn.runAsync(
      'UPDATE bikes SET odometer_km = ?, updated_at = ? WHERE id = ?',
      odometerKm,
      Date.now(),
      id
    )
  )
}

export const deleteBike = async (id: string) => {
  const now = Date.now()
  await withWriteTxn(async (txn) => {
    await txn.runAsync(
      'UPDATE bikes SET deleted_at = ?, active = 0, updated_at = ? WHERE id = ?',
      now,
      now,
      id
    )
    await txn.runAsync('DELETE FROM garage_entries WHERE bike_id = ?', id)
    await txn.runAsync(
      'UPDATE bikes SET active = 1, updated_at = ? WHERE id = (SELECT id FROM bikes WHERE deleted_at IS NULL ORDER BY updated_at DESC LIMIT 1) AND NOT EXISTS (SELECT 1 FROM bikes WHERE active = 1 AND deleted_at IS NULL)',
      now
    )
  })
}
