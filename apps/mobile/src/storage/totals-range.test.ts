import { expect, test } from 'bun:test'
import { rangeStart } from './totals-range'

const wednesday = new Date(2026, 11, 9, 18, 30)

test('week starts on Monday at midnight', () => {
  expect(rangeStart('week', wednesday)).toBe(new Date(2026, 11, 7).getTime())
})

test('a Sunday belongs to the week that started six days earlier', () => {
  expect(rangeStart('week', new Date(2026, 11, 13, 9))).toBe(
    new Date(2026, 11, 7).getTime()
  )
})

test('month, year and all', () => {
  expect(rangeStart('month', wednesday)).toBe(new Date(2026, 11, 1).getTime())
  expect(rangeStart('year', wednesday)).toBe(new Date(2026, 0, 1).getTime())
  expect(rangeStart('all', wednesday)).toBe(0)
})
