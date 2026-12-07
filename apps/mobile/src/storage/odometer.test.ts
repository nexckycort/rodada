import { expect, test } from 'bun:test'
import { odometerDeltaKm } from './odometer'

const finished = {
  status: 'finished' as const,
  odometerAppliedKm: null,
  deletedAt: null,
}

test('a finished ride adds its distance once', () => {
  expect(odometerDeltaKm(finished, 42_500)).toBe(42.5)
})

test('re-analysing or cropping never adds the distance again', () => {
  expect(
    odometerDeltaKm({ ...finished, odometerAppliedKm: 42.5 }, 30_000)
  ).toBe(0)
})

test('rides still recording or deleted do not touch the odometer', () => {
  expect(odometerDeltaKm({ ...finished, status: 'recording' }, 1000)).toBe(0)
  expect(odometerDeltaKm({ ...finished, deletedAt: 1 }, 1000)).toBe(0)
})
