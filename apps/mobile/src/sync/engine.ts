import { uploadStopPhoto } from '@rodada/api-client'
import { File } from 'expo-file-system'
import { api, apiOptions } from '../lib/api'
import { rideTitle } from '../rides/ride-title'
import { getKv, setKv } from '../storage/db'
import { getRide } from '../storage/rides'
import type { GarageRecord } from '../storage/rows'
import {
  dropSyncedData,
  forgetDeletedPhoto,
  listDeletedPhotos,
  listUnsyncedBikes,
  listUnsyncedGarage,
  listUnsyncedPhotos,
  listUnsyncedRides,
  markBikeSynced,
  markGarageSynced,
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
import { pullChanges, saveRemoteEntry } from './pull'

export const loadBacklog = async (): Promise<SyncBacklog> => {
  const [bikes, rides, photos, garage, deletedPhotos] = await Promise.all([
    listUnsyncedBikes(),
    listUnsyncedRides(),
    listUnsyncedPhotos(),
    listUnsyncedGarage(),
    listDeletedPhotos(),
  ])
  return { bikes, rides, photos, garage, deletedPhotos }
}

export const runSync = async (userId: string) => {
  await openAccount(userId)
  const pushed = await planSync(await loadBacklog()).reduce(
    (previous, task) =>
      previous.then(async (current) => {
        if (!shouldRun(current, task)) return current
        const outcome = await runTask(task).then(() => null, classifyError)
        return foldOutcome(current, task, outcome)
      }),
    Promise.resolve(initialRunState)
  )
  if (pushed.stopped !== null) return runResult(pushed)
  const pulled = await pullChanges().then(() => null, classifyError)
  return runResult(foldOutcome(pushed, { kind: 'pull' }, pulled))
}

const openAccount = async (userId: string) => {
  const previous = await getKv(SYNC_USER_KEY)
  if (previous === userId) return
  await (previous === null ? resetSyncState() : dropSyncedData())
  await setKv(SYNC_USER_KEY, userId)
}

const runTask = async (task: SyncTask) => {
  if (task.kind === 'pull') return
  if (task.kind === 'putEntry') return putEntry(task.entry)
  if (task.kind === 'deleteEntry') {
    await api.garage.remove
      .request({ params: { id: task.id } })
      .catch(ignoreMissing)
    return markGarageSynced(task.id, task.updatedAt)
  }
  if (task.kind === 'deletePhoto') {
    await api.photos.remove
      .request({ params: { photoId: task.id } })
      .catch(ignoreMissing)
    return forgetDeletedPhoto(task.id)
  }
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
  if (task.kind === 'putRide') return putRide(task.id)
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

const putEntry = async (entry: GarageRecord) => {
  const stored = await api.garage.upsert.request({
    params: { id: entry.id },
    payload: {
      bikeId: entry.bikeId,
      editedAt: entry.editedAt,
      data: entry.data,
    },
  })
  await markGarageSynced(entry.id, entry.editedAt)
  if (stored.editedAt !== entry.editedAt) await saveRemoteEntry(stored)
}

const putRide = async (id: string) => {
  const ride = await getRide(id)
  if (!ride) return
  await api.rides.upsert.request({
    params: { id },
    payload: rideInput(ride, rideTitle(ride)),
  })
  await markRideSynced(id, ride.updatedAt)
}

const ignoreMissing = (error: unknown) => {
  if (classifyError(error) !== 'missing') throw error
}
