import type { Cost } from '../garage/costs'
import type { Fuel } from '../garage/records'
import { getDb } from './db'

type StopCostRow = {
  id: string
  started_at: number
  expense_amount: number | null
  expense_currency: string | null
  fuel_total_amount: number | null
  fuel_total_currency: string | null
}

export const loadRideCosts = async (
  bikeId: string
): Promise<readonly Cost[]> => {
  const rows = await (
    await getDb()
  ).getAllAsync<StopCostRow>(
    `SELECT s.id, s.started_at, s.expense_amount, s.expense_currency, s.fuel_total_amount, s.fuel_total_currency
     FROM ride_stops s JOIN rides r ON r.id = s.ride_id
     WHERE r.bike_id = ? AND r.deleted_at IS NULL
       AND (s.expense_amount > 0 OR s.fuel_total_amount > 0)`,
    bikeId
  )
  return rows.flatMap((row) => [
    ...stopCost(row, 'ride', row.expense_amount, row.expense_currency),
    ...stopCost(row, 'fuel', row.fuel_total_amount, row.fuel_total_currency),
  ])
}

const stopCost = (
  row: StopCostRow,
  category: 'ride' | 'fuel',
  amount: number | null,
  currency: string | null
): readonly Cost[] =>
  amount === null || currency === null || amount <= 0
    ? []
    : [
        {
          id: `${category}:${row.id}`,
          at: row.started_at,
          category,
          amount: { amount, currency },
        },
      ]

export const loadRideFuel = async (bikeId: string): Promise<readonly Fuel[]> =>
  (
    await (
      await getDb()
    ).getAllAsync<
      StopCostRow & { fuel_liters: number; place_name: string | null }
    >(
      `SELECT s.* FROM ride_stops s JOIN rides r ON r.id = s.ride_id
       WHERE r.bike_id = ? AND r.deleted_at IS NULL AND s.fuel_liters > 0`,
      bikeId
    )
  ).map((row) => ({
    id: row.id,
    bikeId,
    editedAt: row.started_at,
    data: {
      type: 'fuel',
      filledAt: row.started_at,
      odometerKm: null,
      liters: row.fuel_liters,
      total:
        row.fuel_total_amount === null || row.fuel_total_currency === null
          ? null
          : {
              amount: row.fuel_total_amount,
              currency: row.fuel_total_currency,
            },
      fullTank: false,
      missedPrevious: false,
      station: row.place_name,
    },
  }))
