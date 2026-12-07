import type { Bike } from '@rodada/core'
import type { UnsyncedBike, UnsyncedPhoto, UnsyncedRide } from '../storage/sync'
import type { ErrorKind } from './errors'

export type SyncTask =
  | {
      readonly kind: 'putBike'
      readonly bike: Bike
      readonly updatedAt: number
    }
  | {
      readonly kind: 'deleteBike'
      readonly id: string
      readonly updatedAt: number
    }
  | {
      readonly kind: 'forgetBike'
      readonly id: string
      readonly updatedAt: number
    }
  | {
      readonly kind: 'putRide'
      readonly id: string
      readonly updatedAt: number
    }
  | {
      readonly kind: 'deleteRide'
      readonly id: string
      readonly updatedAt: number
    }
  | {
      readonly kind: 'forgetRide'
      readonly id: string
      readonly updatedAt: number
    }
  | { readonly kind: 'uploadPhoto'; readonly photo: UnsyncedPhoto }

export type SyncBacklog = {
  readonly bikes: readonly UnsyncedBike[]
  readonly rides: readonly UnsyncedRide[]
  readonly photos: readonly UnsyncedPhoto[]
}

export const planSync = (backlog: SyncBacklog): SyncTask[] => {
  const deletedRides = new Set(
    backlog.rides
      .filter((ride) => ride.deletedAt !== null)
      .map((ride) => ride.id)
  )
  return [
    ...backlog.bikes.map(bikeTask),
    ...backlog.rides.map(rideTask),
    ...backlog.photos
      .filter((photo) => !deletedRides.has(photo.rideId))
      .map((photo) => ({ kind: 'uploadPhoto' as const, photo })),
  ]
}

export const pendingCounts = (backlog: SyncBacklog) => ({
  bikes: backlog.bikes.length,
  rides: backlog.rides.length,
  photos: backlog.photos.length,
})

export type SyncResult = 'done' | 'offline' | 'unauthorized' | 'failed'

export type RunState = {
  readonly stopped: 'offline' | 'unauthorized' | null
  readonly failures: number
  readonly failedRides: readonly string[]
}

export const initialRunState: RunState = {
  stopped: null,
  failures: 0,
  failedRides: [],
}

export const shouldRun = (state: RunState, task: SyncTask) =>
  state.stopped === null &&
  !(
    task.kind === 'uploadPhoto' && state.failedRides.includes(task.photo.rideId)
  )

export const foldOutcome = (
  state: RunState,
  task: SyncTask,
  outcome: ErrorKind | null
): RunState => {
  if (outcome === null || isHarmless(task, outcome)) return state
  if (outcome === 'offline' || outcome === 'unauthorized')
    return { ...state, stopped: outcome }
  return {
    ...state,
    failures: state.failures + 1,
    failedRides:
      task.kind === 'putRide'
        ? [...state.failedRides, task.id]
        : state.failedRides,
  }
}

export const runResult = (state: RunState): SyncResult =>
  state.stopped ?? (state.failures > 0 ? 'failed' : 'done')

const isHarmless = (task: SyncTask, outcome: ErrorKind) =>
  outcome === 'missing' && task.kind === 'uploadPhoto'

const bikeTask = (entry: UnsyncedBike): SyncTask => {
  if (entry.deletedAt === null)
    return { kind: 'putBike', bike: entry.bike, updatedAt: entry.updatedAt }
  return {
    kind: entry.syncedAt === null ? 'forgetBike' : 'deleteBike',
    id: entry.bike.id,
    updatedAt: entry.updatedAt,
  }
}

const rideTask = (ride: UnsyncedRide): SyncTask => {
  if (ride.deletedAt === null)
    return { kind: 'putRide', id: ride.id, updatedAt: ride.updatedAt }
  return {
    kind: ride.syncedAt === null ? 'forgetRide' : 'deleteRide',
    id: ride.id,
    updatedAt: ride.updatedAt,
  }
}
