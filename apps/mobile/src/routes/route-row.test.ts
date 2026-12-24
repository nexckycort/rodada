import { Database } from 'bun:sqlite'
import { describe, expect, test } from 'bun:test'
import { shapeRoute } from '@rodada/core'
import { MIGRATIONS } from '../storage/migrations'
import {
  previewJson,
  routeData,
  routeFromRow,
  type RouteRow,
  summaryFromRow,
} from './route-row'

const shape = shapeRoute(
  Array.from({ length: 200 }, (_, index) => ({
    lat: 5 + index * 0.0004,
    lon: -75 + Math.sin(index / 9) * 0.004,
    alt: 1800 + index,
  }))
)

const stored = (dataJson: string) => {
  const db = new Database(':memory:')
  MIGRATIONS.forEach((sql) => db.run(sql))
  db.run(
    `INSERT INTO planned_routes VALUES ('r1', 'Alto', 'plan', ?, ?, ?, ?, ?, 1, 1)`,
    [
      shape?.distanceM ?? 0,
      shape?.gainM ?? null,
      shape?.lossM ?? null,
      shape ? previewJson(shape) : '[]',
      dataJson,
    ]
  )
  return db.query<RouteRow, []>('SELECT * FROM planned_routes').get()
}

describe('planned_routes rows', () => {
  test('give back the route that was saved', () => {
    if (shape === null) throw new Error('no shape')
    const row = stored(JSON.stringify(routeData(shape)))
    const route = row && routeFromRow(row)
    expect(route?.source).toBe('plan')
    expect(route?.points).toHaveLength(shape.points.length)
    expect(route?.points[5]?.lat).toBeCloseTo(shape.points[5]?.lat ?? 0, 5)
    expect(route?.elevation.length).toBe(shape.elevation.length)
    expect(row && summaryFromRow(row).previewTrack.length).toBeGreaterThan(2)
  })

  test('a damaged row is a missing route, not a crash', () => {
    const row = stored('{"points":[[1]]}')
    expect(row && routeFromRow(row)).toBeNull()
  })
})
