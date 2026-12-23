import { describe, expect, test } from 'bun:test'
import { picoYPlacaStatus, plateDigit } from './pico-y-placa'

const at = (iso: string) => new Date(iso)

describe('picoYPlacaStatus', () => {
  test('restricts the plate digits of the weekday schedule', () => {
    expect(picoYPlacaStatus('bogota', 6, at('2026-12-09T10:00:00'))).toBe(
      'restricted'
    )
    expect(picoYPlacaStatus('bogota', 0, at('2026-12-09T10:00:00'))).toBe(
      'allowed'
    )
  })

  test('allows outside the peak hours', () => {
    expect(picoYPlacaStatus('bogota', 6, at('2026-12-09T06:59:00'))).toBe(
      'allowed'
    )
    expect(picoYPlacaStatus('bogota', 6, at('2026-12-09T20:00:00'))).toBe(
      'allowed'
    )
  })

  test('allows on weekends', () => {
    expect(picoYPlacaStatus('medellin', 0, at('2026-12-12T10:00:00'))).toBe(
      'allowed'
    )
    expect(picoYPlacaStatus('medellin', 0, at('2026-12-13T10:00:00'))).toBe(
      'allowed'
    )
  })

  test('has no restrictions in Barranquilla', () => {
    expect(picoYPlacaStatus('barranquilla', 3, at('2026-12-09T10:00:00'))).toBe(
      'allowed'
    )
  })
})

describe('plateDigit', () => {
  test('takes the last digit of the plate', () => {
    expect(plateDigit('FTY95G')).toBe(5)
    expect(plateDigit('ABC12D')).toBe(2)
    expect(plateDigit('KIA487')).toBe(7)
  })
  test('is null without digits', () => {
    expect(plateDigit(null)).toBeNull()
    expect(plateDigit('ABC')).toBeNull()
  })
})
