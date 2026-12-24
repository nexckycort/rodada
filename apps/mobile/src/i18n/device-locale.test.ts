import { describe, expect, test } from 'bun:test'
import { localeFor } from './device-locale'

const iphone = { languageCode: 'es', regionCode: 'CO', languageTag: 'es-419' }

describe('localeFor', () => {
  test('writes numbers as the region of the phone does', () => {
    expect(localeFor('es', iphone)).toBe('es-CO')
    expect(localeFor('es', { ...iphone, regionCode: 'MX' })).toBe('es-MX')
  })

  test('keeps the language tag when the phone has no region', () => {
    expect(localeFor('es', { ...iphone, regionCode: null })).toBe('es-419')
  })

  test('falls back when the app is in another language', () => {
    expect(localeFor('en', iphone)).toBe('en-US')
    expect(localeFor('es')).toBe('es-CO')
  })
})
