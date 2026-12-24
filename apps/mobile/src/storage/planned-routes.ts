import { randomUUID } from 'expo-crypto'
import {
  type NewRoute,
  previewJson,
  routeData,
  routeFromRow,
  type RouteRow,
  type RouteSummaryRow,
  type SavedRoute,
  summaryFromRow,
} from '../routes/route-row'
import { getDb, withWriteTxn } from './db'

export const listRoutes = async () =>
  (
    await (
      await getDb()
    ).getAllAsync<RouteSummaryRow>(
      'SELECT id, name, distance_m, gain_m, preview_json FROM planned_routes ORDER BY created_at DESC, id'
    )
  ).map(summaryFromRow)

export const getRoute = async (id: string) => {
  const row = await (
    await getDb()
  ).getFirstAsync<RouteRow>('SELECT * FROM planned_routes WHERE id = ?', id)
  return row && routeFromRow(row)
}

export const saveRoute = (route: NewRoute) =>
  withWriteTxn(async (txn) => {
    const same = await txn.getFirstAsync<{ id: string }>(
      'SELECT id FROM planned_routes WHERE name = ? AND ABS(distance_m - ?) < 1 LIMIT 1',
      route.name,
      route.distanceM
    )
    if (same) return same.id
    const id = randomUUID()
    await insert(txn, { ...route, id, createdAt: Date.now() })
    return id
  })

export const restoreRoute = (route: SavedRoute) =>
  withWriteTxn(async (txn) => (await insert(txn, route)).changes > 0)

export const renameRoute = (id: string, name: string) =>
  withWriteTxn((txn) =>
    txn.runAsync(
      'UPDATE planned_routes SET name = ?, updated_at = ? WHERE id = ?',
      name.trim(),
      Date.now(),
      id
    )
  )

export const deleteRoute = (id: string) =>
  withWriteTxn((txn) =>
    txn.runAsync('DELETE FROM planned_routes WHERE id = ?', id)
  )

const insert = (
  txn: Parameters<Parameters<typeof withWriteTxn>[0]>[0],
  route: SavedRoute
) =>
  txn.runAsync(
    `INSERT OR IGNORE INTO planned_routes
       (id, name, source, distance_m, gain_m, loss_m, preview_json, data_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    route.id,
    route.name,
    route.source,
    route.distanceM,
    route.gainM,
    route.lossM,
    previewJson(route),
    JSON.stringify(routeData(route)),
    route.createdAt,
    Date.now()
  )
