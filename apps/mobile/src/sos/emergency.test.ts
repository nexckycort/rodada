import { describe, expect, test } from 'bun:test'
import { cleanPhone, emergencyNumber, mapsUrl } from './emergency'

describe('emergencyNumber', () => {
  test('uses the number of the country', () => {
    expect(emergencyNumber('CO')).toBe('123')
    expect(emergencyNumber('MX')).toBe('911')
  })

  test('falls back to the one every mobile network answers', () => {
    expect(emergencyNumber('ES')).toBe('112')
    expect(emergencyNumber(null)).toBe('112')
  })
})

describe('cleanPhone', () => {
  test('keeps the digits and the country code', () => {
    expect(cleanPhone(' +57 (300) 123-4567 ')).toBe('+573001234567')
    expect(cleanPhone('300 123 4567')).toBe('3001234567')
  })

  test('rejects what cannot be a phone', () => {
    expect(cleanPhone('')).toBeNull()
    expect(cleanPhone('mamá')).toBeNull()
    expect(cleanPhone('123')).toBeNull()
  })
})

test('mapsUrl points at the position', () => {
  expect(mapsUrl({ lat: 4.7, lon: -74.05 })).toBe(
    'https://maps.google.com/?q=4.700000,-74.050000'
  )
})
