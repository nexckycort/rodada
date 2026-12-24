import { DAY_MS } from '../garage/days'
import { groupGarage } from '../garage/records'
import { type ReminderSubject, ridingPace } from '../reminders/plan'
import { listBikes } from './bikes'
import { getDb } from './db'
import { listGarage } from './garage'

const PACE_DAYS = 90

export const loadPace = async (bikeId: string) => {
  const now = Date.now()
  const row = await (
    await getDb()
  ).getFirstAsync<{ distance_m: number | null; first_at: number | null }>(
    `SELECT SUM(json_extract(stats_json, '$.distanceM')) AS distance_m, MIN(started_at) AS first_at
     FROM rides WHERE bike_id = ? AND status = 'finished' AND deleted_at IS NULL AND started_at >= ?`,
    bikeId,
    now - PACE_DAYS * DAY_MS
  )
  return ridingPace(row?.distance_m ?? 0, row?.first_at ?? null, now)
}

export const loadReminderSubjects = async (): Promise<
  readonly ReminderSubject[]
> =>
  Promise.all(
    (await listBikes()).map(async (bike) => ({
      bikeId: bike.id,
      bikeName: bike.name,
      odometerKm: bike.odometerKm,
      garage: groupGarage(await listGarage(bike.id)),
      kmPerDay: await loadPace(bike.id),
    }))
  )
