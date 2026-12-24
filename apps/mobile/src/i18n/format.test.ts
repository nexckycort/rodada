import { describe, expect, test } from 'bun:test'
import {
  defaultCurrency,
  defaultFuelUnit,
  formatClock,
  formatDistance,
  formatDuration,
  formatMoney,
  formatRoundDistance,
  formatSpeed,
  parseAmount,
  parseDecimal,
} from './format'

describe('formatDuration', () => {
  test('shows hours and minutes', () => {
    expect(formatDuration(4980)).toBe('1 h 23 min')
  })
  test('drops zero minutes', () => {
    expect(formatDuration(7200)).toBe('2 h')
  })
  test('shows minutes only under an hour', () => {
    expect(formatDuration(23 * 60 + 40)).toBe('23 min')
  })
  test('shows seconds under a minute', () => {
    expect(formatDuration(42)).toBe('42 s')
  })
})

describe('formatClock', () => {
  test('pads minutes and seconds', () => {
    expect(formatClock(65)).toBe('01:05')
    expect(formatClock(3725)).toBe('1:02:05')
  })
})

describe('formatRoundDistance', () => {
  test('drops the decimals of an approximate distance', () => {
    expect(formatRoundDistance(50_000, 'es-CO', 'metric')).toBe('50 km')
    expect(formatRoundDistance(50_000, 'en-US', 'imperial')).toBe('31 mi')
  })
})

describe('formatSpeed', () => {
  test('metric', () => {
    expect(formatSpeed(42.26, 'en-US', 'metric')).toBe('42.3 km/h')
  })
  test('imperial', () => {
    expect(formatSpeed(160.9344, 'en-US', 'imperial')).toBe('100.0 mph')
  })
  test('uses the locale decimal separator', () => {
    expect(formatSpeed(42.26, 'es-CO', 'metric')).toBe('42,3 km/h')
  })
})

describe('formatDistance', () => {
  test('two decimals under ten', () => {
    expect(formatDistance(3456, 'en-US', 'metric')).toBe('3.46 km')
  })
  test('one decimal under a hundred', () => {
    expect(formatDistance(45_678, 'en-US', 'metric')).toBe('45.7 km')
  })
  test('miles', () => {
    expect(formatDistance(1609.344, 'en-US', 'imperial')).toBe('1.00 mi')
  })
})

describe('currency', () => {
  test('defaults by region', () => {
    expect(defaultCurrency('CO')).toBe('COP')
    expect(defaultCurrency('mx')).toBe('MXN')
    expect(defaultCurrency(null)).toBe('USD')
    expect(defaultCurrency('JP')).toBe('USD')
  })
  test('pesos colombianos sin decimales', () => {
    expect(formatMoney({ amount: 12_500, currency: 'COP' }, 'es-CO')).toMatch(
      /^\$\s?12\.500$/
    )
  })
  test('dollars with cents', () => {
    expect(formatMoney({ amount: 3.5, currency: 'USD' }, 'en-US')).toBe('$3.50')
  })
})

describe('parseDecimal', () => {
  test('accepts comma or dot', () => {
    expect(parseDecimal('3,5')).toBe(3.5)
    expect(parseDecimal(' 12.25 ')).toBe(12.25)
  })
  test('rejects empty or invalid text', () => {
    expect(parseDecimal('')).toBeNull()
    expect(parseDecimal('abc')).toBeNull()
  })
})

describe('defaultFuelUnit', () => {
  test('gallons where pumps sell by the gallon', () => {
    expect(defaultFuelUnit('CO')).toBe('gallon')
    expect(defaultFuelUnit('MX')).toBe('liter')
    expect(defaultFuelUnit(null)).toBe('liter')
  })
})

describe('parseAmount', () => {
  test('reads thousands the way people type them', () => {
    expect(parseAmount('80.000')).toBe(80_000)
    expect(parseAmount('1.250.000')).toBe(1_250_000)
    expect(parseAmount('80,000')).toBe(80_000)
    expect(parseAmount('$ 80000')).toBe(80_000)
  })
  test('keeps decimals', () => {
    expect(parseAmount('12,5')).toBe(12.5)
    expect(parseAmount('1.234,56')).toBe(1234.56)
    expect(parseAmount('1,234.56')).toBe(1234.56)
  })
  test('has no value for empty text', () => {
    expect(parseAmount('')).toBeNull()
  })
})
