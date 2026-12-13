import { describe, expect, test } from 'bun:test'
import {
  documentStatus,
  daysUntil,
  formatCheckedAt,
  formatDay,
} from './legal-status'

const today = new Date('2026-12-11T15:30:00')

describe('documentStatus', () => {
  test('is expired when the date is in the past', () => {
    expect(documentStatus('2026-12-10', today)).toBe('expired')
  })
  test('is expired on the day before, valid today', () => {
    expect(documentStatus('2026-12-11', today)).toBe('expiring')
  })
  test('expires within a month reads as expiring soon', () => {
    expect(documentStatus('2027-01-09', today)).toBe('expiring')
    expect(documentStatus('2027-01-11', today)).toBe('valid')
  })
  test('no date has no status', () => {
    expect(documentStatus(null, today)).toBeNull()
  })
})

describe('daysUntil', () => {
  test('counts whole days from today', () => {
    expect(daysUntil('2026-12-11', today)).toBe(0)
    expect(daysUntil('2026-12-12', today)).toBe(1)
    expect(daysUntil('2026-12-10', today)).toBe(-1)
  })
})

describe('formatDay', () => {
  test('formats in Spanish and English', () => {
    expect(formatDay('2027-09-05', 'es-CO')).toMatch(/^5 de sept? de 2027$/)
    expect(formatDay('2027-09-05', 'en-US')).toBe('Sep 5, 2027')
  })
})

describe('formatCheckedAt', () => {
  test('formats date and time', () => {
    expect(formatCheckedAt(Date.parse('2026-12-11T21:56:00'), 'es-CO')).toBe(
      '11 de dic, 21:56'
    )
  })
})
