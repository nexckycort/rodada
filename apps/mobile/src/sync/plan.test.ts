import { describe, expect, test } from 'bun:test'
import type { Bike } from '@rodada/core'
import type { GarageRecord } from '../storage/rows'
import {
  foldOutcome,
  initialRunState,
  pendingCounts,
  planSync,
  runResult,
  shouldRun,
  type SyncBacklog,
  type SyncTask,
} from './plan'

const bike = (id: string): Bike => ({
  id,
  name: 'La negra',
  brand: null,
  model: null,
  cc: null,
  odometerKm: 0,
  kmPerLiter: null,
  fuelPricePerLiter: null,
  fuelUnit: 'liter',
  plate: null,
  year: null,
  tankLiters: null,
})

const photo = (id: string, rideId: string) => ({
  id,
  rideId,
  stopId: `stop-${rideId}`,
  uri: `file:///${id}.jpg`,
})

const expense = (id: string): GarageRecord => ({
  id,
  bikeId: 'bike-new',
  editedAt: 1,
  data: {
    type: 'expense',
    category: 'gear',
    spentAt: 1,
    amount: { amount: 90_000, currency: 'COP' },
    note: null,
  },
})

const backlog: SyncBacklog = {
  bikes: [
    { bike: bike('bike-new'), updatedAt: 1, deletedAt: null, syncedAt: null },
    { bike: bike('bike-gone'), updatedAt: 2, deletedAt: 2, syncedAt: 1 },
    { bike: bike('bike-never'), updatedAt: 3, deletedAt: 3, syncedAt: null },
  ],
  rides: [
    { id: 'ride-edited', updatedAt: 10, deletedAt: null, syncedAt: 5 },
    { id: 'ride-gone', updatedAt: 11, deletedAt: 11, syncedAt: 5 },
    { id: 'ride-never', updatedAt: 12, deletedAt: 12, syncedAt: null },
  ],
  photos: [photo('photo-1', 'ride-edited'), photo('photo-2', 'ride-gone')],
  garage: [
    { entry: expense('entry-new'), deletedAt: null },
    { entry: expense('entry-gone'), deletedAt: 2 },
  ],
  deletedPhotos: ['photo-3'],
}

describe('planSync', () => {
  test('sends bikes, then their garage, then rides, then photos', () => {
    expect(planSync(backlog).map((task) => task.kind)).toEqual([
      'putBike',
      'deleteBike',
      'forgetBike',
      'putEntry',
      'deleteEntry',
      'putRide',
      'deleteRide',
      'forgetRide',
      'deletePhoto',
      'uploadPhoto',
    ])
  })

  test('skips photos of rides deleted on the phone', () => {
    expect(
      planSync(backlog).flatMap((task) =>
        task.kind === 'uploadPhoto' ? [task.photo.id] : []
      )
    ).toEqual(['photo-1'])
  })

  test('counts what is waiting', () => {
    expect(pendingCounts(backlog)).toEqual({
      bikes: 3,
      rides: 3,
      photos: 3,
      garage: 2,
    })
  })
})

describe('run state', () => {
  const putRide: SyncTask = { kind: 'putRide', id: 'ride-1', updatedAt: 1 }
  const upload: SyncTask = {
    kind: 'uploadPhoto',
    photo: photo('photo-1', 'ride-1'),
  }

  test('finishes clean when every task succeeds', () => {
    expect(runResult(foldOutcome(initialRunState, putRide, null))).toBe('done')
  })

  test('stops the run when the network is gone', () => {
    const state = foldOutcome(initialRunState, putRide, 'offline')
    expect(shouldRun(state, upload)).toBe(false)
    expect(runResult(state)).toBe('offline')
  })

  test('stops the run when the session expired', () => {
    expect(
      runResult(foldOutcome(initialRunState, putRide, 'unauthorized'))
    ).toBe('unauthorized')
  })

  test('keeps going after a failed ride but holds back its photos', () => {
    const state = foldOutcome(initialRunState, putRide, 'failed')
    expect(shouldRun(state, upload)).toBe(false)
    expect(
      shouldRun(state, { kind: 'putRide', id: 'ride-2', updatedAt: 1 })
    ).toBe(true)
    expect(runResult(state)).toBe('failed')
  })

  test('ignores a photo whose stop the server no longer has', () => {
    expect(runResult(foldOutcome(initialRunState, upload, 'missing'))).toBe(
      'done'
    )
  })
})
