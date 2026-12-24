import type { GpsSample } from '@rodada/core'
import type { LocationObject } from 'expo-location'
import * as TaskManager from 'expo-task-manager'
import { appendToActiveRide } from '../storage/recording'
import { emitSamples } from './bus'
import { RECORDING_TASK, stopLocationUpdates } from './location'
import { mergePending, RETRY_DELAYS_MS, withRetry } from './retry'
import { toSamples } from './samples'
import { watchRecording } from './watchdog'

const unsaved: { samples: readonly GpsSample[] } = { samples: [] }

const sleep = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms)
  })

const persist = async (samples: readonly GpsSample[]) => {
  const batch = mergePending(unsaved.samples, samples)
  unsaved.samples = batch
  const rideId = await withRetry(
    () => appendToActiveRide(batch),
    RETRY_DELAYS_MS,
    sleep
  ).catch(() => undefined)
  if (rideId === undefined) return
  const saved = new Set(batch)
  unsaved.samples = unsaved.samples.filter((sample) => !saved.has(sample))
  if (rideId === null) {
    unsaved.samples = []
    await stopLocationUpdates().catch(() => undefined)
    return
  }
  emitSamples(rideId, batch)
  await watchRecording(batch).catch(() => undefined)
}

if (!TaskManager.isTaskDefined(RECORDING_TASK))
  TaskManager.defineTask<{ locations: LocationObject[] }>(
    RECORDING_TASK,
    async (body) => {
      if (body.error || !body.data) return
      await persist(toSamples(body.data.locations))
    }
  )
