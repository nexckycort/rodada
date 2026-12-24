import { describe, expect, test } from 'bun:test'
import { addMonths, isoDay } from '../garage/days'
import { daysUntil, documentStatus } from '../papers/legal-status'
import { dailyTimeline, TIMELINE_DAYS } from './timeline'

const now = new Date(2026, 11, 24, 21, 40)

describe('dailyTimeline', () => {
  test('shows today at once and every later day from its midnight', () => {
    const entries = dailyTimeline(now, isoDay, 9)
    expect(entries.map((entry) => entry.props)).toEqual([
      '2026-12-24',
      '2026-12-25',
      '2026-12-26',
      '2026-12-27',
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
    ])
    expect(entries[0]?.date).toEqual(now)
    expect(entries[1]?.date).toEqual(new Date(2026, 11, 25))
  })

  test('counts down and expires without opening the app', () => {
    const expiresOn = '2026-12-27'
    const entries = dailyTimeline(now, (day) => ({
      left: daysUntil(expiresOn, day),
      status: documentStatus(expiresOn, day),
    }))
    expect(entries.slice(0, 5).map((entry) => entry.props)).toEqual([
      { left: 3, status: 'expiring' },
      { left: 2, status: 'expiring' },
      { left: 1, status: 'expiring' },
      { left: 0, status: 'expiring' },
      { left: -1, status: 'expired' },
    ])
  })

  test('covers a month in strictly increasing order', () => {
    const times = dailyTimeline(now, () => null).map((entry) =>
      entry.date.getTime()
    )
    expect(times).toHaveLength(TIMELINE_DAYS)
    expect(times).toEqual([...new Set(times)].sort((a, b) => a - b))
    expect(times.at(-1)).toBeGreaterThan(
      addMonths(now, 1).getTime() - 3 * 864e5
    )
  })
})
