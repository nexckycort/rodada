import type { GpsSample } from '@rodada/core'
import {
  AndroidImportance,
  cancelScheduledNotificationAsync,
  dismissNotificationAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
} from 'expo-notifications'
import { Platform } from 'react-native'
import { strings } from '../i18n/strings'
import {
  initialWatch,
  SILENT_AFTER_MS,
  STILL_AFTER_MS,
  type WatchState,
  watchStep,
} from './watch-plan'

const CHANNEL = 'recording-alerts'

const SILENT = 'recording-silent'
const STILL = 'recording-still'

export const RECORDING_NOTICES: readonly string[] = [SILENT, STILL]

const watch: { state: WatchState } = { state: initialWatch }

export const watchRecording = async (samples: readonly GpsSample[]) => {
  const next = watchStep(watch.state, samples, Date.now())
  if (!next.silent && !next.still) return
  const first = watch.state === initialWatch
  watch.state = next.state
  if (first && Platform.OS === 'android')
    await setNotificationChannelAsync(CHANNEL, {
      name: strings.recording.alerts.channel,
      importance: AndroidImportance.HIGH,
    })
  if (next.silent)
    await scheduleIn(SILENT, strings.recording.alerts.silent, SILENT_AFTER_MS)
  if (next.still)
    await scheduleIn(STILL, strings.recording.alerts.still, STILL_AFTER_MS)
}

export const stopWatching = async () => {
  watch.state = initialWatch
  await Promise.all(
    RECORDING_NOTICES.flatMap((id) => [
      cancelScheduledNotificationAsync(id),
      dismissNotificationAsync(id),
    ])
  )
}

const scheduleIn = (
  identifier: string,
  text: { readonly title: string; readonly body: string },
  delayMs: number
) =>
  scheduleNotificationAsync({
    identifier,
    content: { title: text.title, body: text.body, data: { open: 'record' } },
    trigger: {
      type: SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: delayMs / 1000,
      channelId: CHANNEL,
    },
  })
