import { describe, expect, test } from 'bun:test'
import { haversineM } from '@rodada/core'
import { type AreaPack, boxAround, toAreas } from './areas'

const pack = (changes: Partial<AreaPack>): AreaPack => ({
  areaId: 'a',
  name: 'Medellín',
  createdAt: 1,
  state: 'complete',
  completed: 10,
  required: 10,
  bytes: 100,
  ...changes,
})

describe('boxAround', () => {
  test('reaches the same distance in every direction', () => {
    const center = { lat: 6.25, lon: -75.57 }
    const [west, south, east, north] = boxAround(center, 40)
    const reach = [
      { lat: center.lat, lon: west },
      { lat: center.lat, lon: east },
      { lat: south, lon: center.lon },
      { lat: north, lon: center.lon },
    ].map((edge) => haversineM(center, edge) / 1000)
    reach.forEach((km) => expect(Math.abs(km - 40)).toBeLessThan(0.5))
  })
})

describe('toAreas', () => {
  test('joins the light and dark downloads, which share their tiles', () => {
    const [area] = toAreas([
      pack({}),
      pack({ state: 'active', completed: 5, bytes: 50 }),
    ])
    expect(area).toEqual({
      id: 'a',
      name: 'Medellín',
      status: 'downloading',
      progress: 0.75,
      bytes: 100,
    })
  })

  test('is ready only when both finish, and paused when none moves', () => {
    expect(toAreas([pack({}), pack({})])[0]?.status).toBe('ready')
    expect(
      toAreas([pack({}), pack({ state: 'inactive', required: 0 })])[0]
    ).toMatchObject({ status: 'paused', progress: 0.5 })
  })

  test('shows the newest area first', () => {
    expect(
      toAreas([pack({}), pack({ areaId: 'b', createdAt: 2 })]).map(
        (area) => area.id
      )
    ).toEqual(['b', 'a'])
  })
})
