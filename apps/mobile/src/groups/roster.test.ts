import { describe, expect, test } from 'bun:test'
import { groupBounds, initialsOf, rosterRows } from './roster'

const member = (id: string, lat: number | null, ageS = 5) => ({
  id,
  name: id,
  organizer: false,
  position: lat === null ? null : { lat, lon: 0, ageS, stoppedS: 0 },
})

describe('rosterRows', () => {
  const members = [
    member('hidden', null),
    member('far', 0.1),
    member('me', 0),
    member('near', 0.01, 100),
  ]

  test('lists the others, the closest first', () => {
    const rows = rosterRows(members, 'me', { lat: 0, lon: 0 }, 0)
    expect(rows.map((row) => row.id)).toEqual(['near', 'far', 'hidden'])
    expect(rows[0]?.distanceM).toBeCloseTo(1112, 0)
    expect(rows[2]?.distanceM).toBeNull()
  })

  test('keeps the ages true between answers', () => {
    const near = rosterRows(members, 'me', null, 30)[1]
    expect(near).toMatchObject({
      id: 'near',
      distanceM: null,
      seenS: 130,
      status: { kind: 'lost', forS: 130 },
    })
  })
})

describe('initialsOf', () => {
  test('takes up to two letters', () => {
    expect(initialsOf('ana maría gómez')).toBe('AM')
    expect(initialsOf('  Ñato ')).toBe('Ñ')
    expect(initialsOf('')).toBe('')
  })
})

describe('groupBounds', () => {
  test('gives a single rider some room', () => {
    const bounds = groupBounds([{ lat: 4, lon: -74 }])
    expect((bounds?.maxLat ?? 0) - (bounds?.minLat ?? 0)).toBeCloseTo(0.01)
    expect(groupBounds([])).toBeNull()
  })

  test('leaves a spread group as it is', () => {
    expect(
      groupBounds([
        { lat: 4, lon: -74 },
        { lat: 5, lon: -73 },
      ])
    ).toEqual({ minLat: 4, maxLat: 5, minLon: -74, maxLon: -73 })
  })
})
