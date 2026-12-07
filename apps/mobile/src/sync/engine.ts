import { uploadStopPhoto } from '@rodada/api-client'
import { File } from 'expo-file-system'
import { api, apiOptions } from '../lib/api'
import { rideTitle } from '../rides/ride-title'
import { getKv, setKv } from '../storage/db'
import { getRide } from '../storage/rides'
import {
  listUnsyncedBikes,
  listUnsyncedPhotos,
  listUnsyncedRides,
  markBikeSynced,
  markPhotoSynced,
  markRideSynced,
  resetSyncState,
  SYNC_USER_KEY,
} from '../storage/sync'
import { classifyError } from './errors'
import { bikeInput, rideInput } from './payload'
import {
  foldOutcome,
  initialRunState,
  planSync,
  runResult,
  shouldRun,
  type SyncBacklog,
  type SyncTask,
} from './plan'

export const loadBacklog = async (): Promise<SyncBacklog> => {
  const [bikes, rides, photos] = await Promise.all([
    listUnsyncedBikes(),
    listUnsyncedRides(),
    listUnsyncedPhotos(),
  ])
  return { bikes, rides, photos }
}

export const runSync = async (userId: string) => {
  if ((await getKv(SYNC_USER_KEY)) !== userId) {
    await resetSyncState()
    await setKv(SYNC_USER_KEY, userId)
  }
  const state = await planSync(await loadBacklog()).reduce(
    (previous, task) =>
      previous.then(async (current) => {
        if (!shouldRun(current, task)) return current
        const outcome = await runTask(task).then(() => null, classifyError)
        return foldOutcome(current, task, outcome)
      }),
    Promise.resolve(initialRunState)
  )
  return runResult(state)
}

const runTask = async (task: SyncTask) => {
  if (task.kind === 'putBike') {
    await api.bikes.upsert.request({
      params: { id: task.bike.id },
      payload: bikeInput(task.bike),
    })
    return markBikeSynced(task.bike.id, task.updatedAt)
  }
  if (task.kind === 'deleteBike') {
    await api.bikes.remove
      .request({ params: { id: task.id } })
      .catch(ignoreMissing)
    return markBikeSynced(task.id, task.updatedAt)
  }
  if (task.kind === 'forgetBike') return markBikeSynced(task.id, task.updatedAt)
  if (task.kind === 'putRide') return putRide(task.id, task.updatedAt)
  if (task.kind === 'deleteRide') {
    await api.rides.remove
      .request({ params: { id: task.id } })
      .catch(ignoreMissing)
    return markRideSynced(task.id, task.updatedAt)
  }
  if (task.kind === 'forgetRide') return markRideSynced(task.id, task.updatedAt)
  const stored = await uploadStopPhoto(
    apiOptions,
    {
      rideId: task.photo.rideId,
      stopId: task.photo.stopId,
      photoId: task.photo.id,
    },
    await new File(task.photo.uri).arrayBuffer()
  )
  return markPhotoSynced(task.photo.id, stored.url)
}

const putRide = async (id: string, updatedAt: number) => {
  const ride = await getRide(id)
  if (!ride) return
  await api.rides.upsert.request({
    params: { id },
    payload: rideInput(ride, rideTitle(ride)),
  })
  await markRideSynced(id, updatedAt)
}

const ignoreMissing = (error: unknown) => {
  if (classifyError(error) !== 'missing') throw error
}
