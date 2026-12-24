import { describe, expect, test } from 'bun:test'
import { roadDistance } from './distance-text'

describe('roadDistance', () => {
  test('uses round meters nearby and kilometers beyond', () => {
    expect(roadDistance(43, 'es-CO', 'metric')).toBe('40 m')
    expect(roadDistance(620, 'es-CO', 'metric')).toBe('600 m')
    expect(roadDistance(980, 'es-CO', 'metric')).toBe('0,98 km')
    expect(roadDistance(12_340, 'es-CO', 'metric')).toBe('12,3 km')
  })

  test('uses feet and miles for imperial riders', () => {
    expect(roadDistance(60, 'en-US', 'imperial')).toBe('200 ft')
    expect(roadDistance(3219, 'en-US', 'imperial')).toBe('2.00 mi')
  })
})
