import { getDb } from '../storage/db'

export type ExpenseMonth = {
  readonly month: string
  readonly total: number
  readonly currency: string
  readonly count: number
}

export const bikeExpenses = async (
  bikeId: string
): Promise<readonly ExpenseMonth[]> => {
  const db = await getDb()
  const rows = await db.getAllAsync<{
    month: string
    total: number
    currency: string
    count: number
  }>(
    `SELECT strftime('%Y-%m', ride_stops.started_at) AS month,
       SUM(ride_stops.expense_amount) AS total,
       MAX(ride_stops.expense_currency) AS currency,
       COUNT(*) AS count
     FROM ride_stops JOIN rides ON rides.id = ride_stops.ride_id
     WHERE rides.bike_id = ? AND rides.deleted_at IS NULL
       AND ride_stops.expense_amount IS NOT NULL
     GROUP BY month, ride_stops.expense_currency
     ORDER BY month DESC`,
    bikeId
  )
  return rows
}
