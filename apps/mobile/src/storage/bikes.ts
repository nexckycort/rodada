import type { Bike } from '@rodada/core'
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

export const saveBike = async (bike: Bike) => {
  const now = Date.now()
  await withWriteTxn(async (txn) => {
    await txn.runAsync(
      `INSERT INTO bikes (id, name, brand, model, cc, odometer_km, km_per_liter, fuel_price_amount, fuel_price_currency, fuel_unit, active, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOT EXISTS (SELECT 1 FROM bikes WHERE active = 1 AND deleted_at IS NULL), ?)
       ON CONFLICT (id) DO UPDATE SET name = excluded.name, brand = excluded.brand, model = excluded.model, cc = excluded.cc,
         odometer_km = excluded.odometer_km, km_per_liter = excluded.km_per_liter, fuel_price_amount = excluded.fuel_price_amount,
         fuel_price_currency = excluded.fuel_price_currency, fuel_unit = excluded.fuel_unit, updated_at = excluded.updated_at, deleted_at = NULL`,
      [...bikeParams(bike), now]
    )
  })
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

export const deleteBike = async (id: string) => {
  const now = Date.now()
  await withWriteTxn(async (txn) => {
    await txn.runAsync(
      'UPDATE bikes SET deleted_at = ?, active = 0, updated_at = ? WHERE id = ?',
      now,
      now,
      id
    )
    await txn.runAsync(
      'UPDATE bikes SET active = 1, updated_at = ? WHERE id = (SELECT id FROM bikes WHERE deleted_at IS NULL ORDER BY updated_at DESC LIMIT 1) AND NOT EXISTS (SELECT 1 FROM bikes WHERE active = 1 AND deleted_at IS NULL)',
      now
    )
  })
}
