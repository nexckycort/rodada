import { Database } from 'bun:sqlite'
import { describe, expect, test } from 'bun:test'
import { MIGRATIONS } from './migrations'
import { type GarageRow, garageFromRow } from './rows'

const databaseAt = (version: number) => {
  const db = new Database(':memory:')
  MIGRATIONS.slice(0, version).forEach((sql) => db.run(sql))
  return db
}

describe('migrations', () => {
  test('keep the services saved before the garage existed', () => {
    const db = databaseAt(3)
    db.run(
      `INSERT INTO bike_maintenance (id, bike_id, kind, performed_at, odometer_km, note, created_at)
       VALUES ('service-1', 'bike-1', 'oil', 1000, 12400.5, 'Motul "5100"', 2000)`
    )
    MIGRATIONS.slice(3).forEach((sql) => db.run(sql))
    const rows = db
      .query<GarageRow, []>('SELECT * FROM garage_entries')
      .all()
      .map(garageFromRow)
    expect(rows).toEqual([
      {
        id: 'service-1',
        bikeId: 'bike-1',
        editedAt: 2000,
        data: {
          type: 'service',
          kind: 'oil',
          performedAt: 1000,
          odometerKm: 12_400.5,
          cost: null,
          workshop: null,
          note: 'Motul "5100"',
        },
      },
    ])
  })
})
