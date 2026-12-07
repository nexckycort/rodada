import { describe, expect, test } from 'bun:test'
import { BACKOFF, backoffDelay } from './backoff'

describe('backoffDelay', () => {
  test('doubles the ceiling on each attempt', () => {
    expect([0, 1, 2].map((attempt) => backoffDelay(attempt, () => 1))).toEqual([
      BACKOFF.baseMs,
      BACKOFF.baseMs * 2,
      BACKOFF.baseMs * 4,
    ])
  })

  test('jitters between half and the full ceiling', () => {
    expect(backoffDelay(1, () => 0)).toBe(BACKOFF.baseMs)
    expect(backoffDelay(1, () => 0.5)).toBe(BACKOFF.baseMs * 1.5)
  })

  test('never waits longer than the maximum', () => {
    expect(backoffDelay(40, () => 1)).toBe(BACKOFF.maxMs)
  })
})
