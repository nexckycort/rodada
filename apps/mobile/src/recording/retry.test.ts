import { expect, test } from 'bun:test'
import type { GpsSample } from '@rodada/core'
import { MAX_PENDING_SAMPLES, mergePending, withRetry } from './retry'

const noSleep = () => Promise.resolve()

test('retries a busy database until the batch is written', async () => {
  const attempts = { count: 0 }
  const result = await withRetry(
    () => {
      attempts.count += 1
      return attempts.count < 3
        ? Promise.reject(new Error('SQLITE_BUSY'))
        : Promise.resolve('ride-1')
    },
    [1, 1, 1],
    noSleep
  )
  expect(result).toBe('ride-1')
  expect(attempts.count).toBe(3)
})

test('gives up after the last delay', async () => {
  await expect(
    withRetry(() => Promise.reject(new Error('busy')), [1], noSleep)
  ).rejects.toThrow('busy')
})

const sample = (t: number): GpsSample => ({
  t,
  lat: 4.6,
  lon: -74.08,
  alt: null,
  accuracy: 5,
  speed: null,
  heading: null,
})

test('unsaved samples are kept, deduplicated and in order', () => {
  expect(
    mergePending([sample(2), sample(1)], [sample(2), sample(3)]).map((s) => s.t)
  ).toEqual([1, 2, 3])
})

test('the unsaved buffer is bounded', () => {
  const many = Array.from({ length: MAX_PENDING_SAMPLES + 10 }, (_, i) =>
    sample(i)
  )
  const merged = mergePending([], many)
  expect(merged).toHaveLength(MAX_PENDING_SAMPLES)
  expect(merged[0]?.t).toBe(10)
})
