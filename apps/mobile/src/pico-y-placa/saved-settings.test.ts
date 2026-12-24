import { describe, expect, test } from 'bun:test'
import { DEFAULT_SETTINGS, parseSettings } from './saved-settings'

describe('parseSettings', () => {
  test('reads back what was saved', () => {
    const settings = {
      cities: ['medellin', 'cucuta'],
      groups: { cucuta: 'local' },
      evening: false,
      morning: true,
    }
    expect(parseSettings(JSON.stringify(settings))).toEqual(settings)
  })

  test('keeps the cities chosen per bike in earlier versions', () => {
    expect(
      parseSettings(
        JSON.stringify({
          one: { city: 'medellin', digit: 4 },
          two: { city: 'medellin', digit: 7 },
          three: { city: 'bogota', digit: 1 },
        })
      )
    ).toEqual({ ...DEFAULT_SETTINGS, cities: ['medellin', 'bogota'] })
  })

  test('starts clean from a damaged file', () => {
    expect(parseSettings('{')).toEqual(DEFAULT_SETTINGS)
    expect(parseSettings('')).toEqual(DEFAULT_SETTINGS)
    expect(parseSettings('{}')).toEqual(DEFAULT_SETTINGS)
  })
})
