import { photoPath } from '@rodada/api-client'
import {
  Cursor,
  GarageData,
  type GarageEntry,
  type RideVersion,
  type SyncChange,
} from '@rodada/contracts'
import { Predicate, Schema } from 'effect'
import { api } from '../lib/api'
import { getKv, setKv } from '../storage/db'
import {
  forgetRemote,
  forgetRemotePhotos,
  forgetRemoteRide,
  importBike,
  importGarageEntry,
  importPhoto,
  importRide,
  photoChanges,
  rideState,
} from '../storage/pull'
import { SYNC_CURSOR_KEY } from '../storage/sync'
import { classifyError } from './errors'

const PAGE_SIZE = 50

export const pullChanges = async (): Promise<void> => {
  const cursor = await getKv(SYNC_CURSOR_KEY)
  const page = await api.sync.changes
    .request({
      query: {
        limit: PAGE_SIZE,
        ...(cursor === null ? {} : { cursor: Cursor.make(cursor) }),
      },
    })
    .catch(async (error: unknown) => {
      if (Predicate.isTagged(error, 'InvalidCursor'))
        await setKv(SYNC_CURSOR_KEY, null)
      throw error
    })
  await page.data.reduce(
    (previous, change) =>
      previous.then(async () => {
        await applyChange(change)
      }),
    Promise.resolve()
  )
  if (page.cursor !== null) await setKv(SYNC_CURSOR_KEY, page.cursor)
  if (page.hasMore) return pullChanges()
}

const isKnownData = Schema.is(GarageData)

export const saveRemoteEntry = async (entry: GarageEntry) => {
  if (isKnownData(entry.data))
    await importGarageEntry({ ...entry, data: entry.data })
}

const applyChange = async (change: SyncChange) => {
  if (change.entity === 'bike')
    return change.bike === null
      ? forgetRemote('bikes', change.id)
      : importBike(change.bike)
  if (change.entity === 'garage')
    return change.garage === null
      ? forgetRemote('garage_entries', change.id)
      : saveRemoteEntry(change.garage)
  if (change.entity !== 'ride') return
  return change.ride === null
    ? forgetRemoteRide(change.id)
    : pullRide(change.id, change.ride)
}

const pullRide = async (id: string, version: RideVersion) => {
  const state = await rideState(id, version)
  if (state === 'edited') return
  if (state === 'outdated') {
    const ride = await skipMissing(api.rides.get.request({ params: { id } }))
    if (ride === null) return
    await importRide(ride)
  }
  const { missing, removed } = await photoChanges(id, version)
  await forgetRemotePhotos(removed)
  await missing.reduce(
    (previous, photo) =>
      previous.then(async () => {
        const bytes = await skipMissing(
          api.photos.get.request({ params: { photoId: photo.id } })
        )
        if (bytes !== null)
          await importPhoto(
            photo,
            async (file) => {
              await file.write(bytes)
            },
            photoPath(photo.id)
          )
      }),
    Promise.resolve()
  )
}

const skipMissing = <T>(request: Promise<T>) =>
  request.catch((error: unknown) => {
    if (classifyError(error) !== 'missing') throw error
    return null
  })
