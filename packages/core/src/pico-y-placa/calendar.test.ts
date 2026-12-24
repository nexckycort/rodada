import { describe, expect, test } from 'bun:test'
import {
  addDays,
  bogotaClock,
  bogotaDay,
  bogotaInstant,
  colombianHolidays,
  weekdayOf,
} from './calendar.ts'

describe('colombianHolidays', () => {
  test('matches the published calendar of 2027', () => {
    expect(colombianHolidays(2027)).toEqual([
      '2027-01-01',
      '2027-01-11',
      '2027-03-22',
      '2027-03-25',
      '2027-03-26',
      '2027-05-01',
      '2027-05-10',
      '2027-05-31',
      '2027-06-07',
      '2027-07-05',
      '2027-07-12',
      '2027-07-20',
      '2027-08-07',
      '2027-08-16',
      '2027-10-18',
      '2027-11-01',
      '2027-11-15',
      '2027-12-08',
      '2027-12-25',
    ])
  })

  test('has the Chiquinquirá holiday only since the 2026 law', () => {
    expect(colombianHolidays(2025)).toHaveLength(18)
    expect(colombianHolidays(2025)).not.toContain('2025-07-14')
    expect(colombianHolidays(2026)).toContain('2026-07-13')
  })

  test('follows Easter when it moves', () => {
    expect(colombianHolidays(2024)).toContain('2024-03-29')
    expect(colombianHolidays(2025)).toContain('2025-04-18')
    expect(colombianHolidays(2026)).toContain('2026-04-03')
    expect(colombianHolidays(2028)).toContain('2028-04-14')
  })
})

describe('Bogotá time', () => {
  test('changes the day at midnight in Bogotá, not in UTC', () => {
    expect(bogotaDay(new Date('2026-12-25T04:59:00Z'))).toBe('2026-12-24')
    expect(bogotaDay(new Date('2026-12-25T05:00:00Z'))).toBe('2026-12-25')
    expect(bogotaClock(new Date('2026-12-25T04:59:00Z'))).toBe('23:59')
  })

  test('places a local hour on the right instant', () => {
    expect(bogotaInstant('2026-12-31', '19:00').toISOString()).toBe(
      '2027-01-01T00:00:00.000Z'
    )
  })

  test('walks days across the year', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(weekdayOf('2026-12-24')).toBe(3)
    expect(weekdayOf('2026-12-27')).toBe(6)
  })
})
