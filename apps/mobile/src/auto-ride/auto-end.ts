import {
  type GpsSample,
  initialStillness,
  stepStillness,
  stillMs,
} from '@rodada/core'
import { Option, Schema } from 'effect'
import {
  AndroidImportance,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
} from 'expo-notifications'
import { Platform } from 'react-native'
import { queryClient } from '../components/query-client'
import { strings } from '../i18n/strings'
import { onSamples } from '../recording/bus'
import { recoverActiveRide, useRecorder } from '../recording/recorder'
import { rideKeys } from '../rides/queries'
import { getKv, setKv } from '../storage/db'
import { setRideCrop } from '../storage/rides'
import { CROP_TAIL_MS, END_AFTER_MS } from './plan'
import { useAutoRide } from './settings'

const ENDED_KEY = 'autoRide.ended'

const CHANNEL = 'auto-ride'

const ENDED_NOTICE = 'auto-ride-ended'

const EndedRide = Schema.Struct({
  rideId: Schema.String,
  endedAt: Schema.Number,
})

const decodeEnded = Schema.decodeUnknownOption(Schema.fromJsonString(EndedRide))

const watch = { stillness: initialStillness, ending: false }

export const registerAutoEnd = () => {
  onSamples((rideId, samples) => void follow(rideId, samples))
  useRecorder.subscribe((state, previous) => {
    if (state.status === 'idle' && previous.status !== 'idle')
      watch.stillness = initialStillness
  })
}

export const lastEndedAlone = async () => {
  const saved = await getKv(ENDED_KEY)
  return saved === null ? null : Option.getOrNull(decodeEnded(saved))
}

export const forgetEndedAlone = () => setKv(ENDED_KEY, null)

const follow = async (rideId: string, samples: readonly GpsSample[]) => {
  watch.stillness = samples.reduce(stepStillness, watch.stillness)
  if (
    watch.ending ||
    !useAutoRide.getState().endsAlone ||
    stillMs(watch.stillness) < END_AFTER_MS
  )
    return
  watch.ending = true
  await endStillRide(rideId, watch.stillness.since ?? Date.now()).catch(
    () => undefined
  )
  watch.ending = false
}

const endStillRide = async (rideId: string, stillSince: number) => {
  if (!useRecorder.getState().ready) await recoverActiveRide()
  const recorder = useRecorder.getState()
  if (recorder.status !== 'recording' || recorder.rideId !== rideId) return
  const startedAt = recorder.startedAt ?? 0
  await recorder.finish()
  const endedAt = Date.now()
  await setKv(ENDED_KEY, JSON.stringify({ rideId, endedAt }))
  await setRideCrop(rideId, {
    from: startedAt,
    to: stillSince + CROP_TAIL_MS,
  }).catch(() => undefined)
  await queryClient.invalidateQueries({ queryKey: rideKeys.all })
  void announce(rideId).catch(() => undefined)
}

const announce = async (rideId: string) => {
  if (Platform.OS === 'android')
    await setNotificationChannelAsync(CHANNEL, {
      name: strings.autoRide.notices.channel,
      importance: AndroidImportance.HIGH,
    })
  await scheduleNotificationAsync({
    identifier: ENDED_NOTICE,
    content: {
      title: strings.autoRide.notices.endedTitle,
      body: strings.autoRide.notices.endedBody,
      data: { open: 'ride', rideId },
    },
    trigger: Platform.OS === 'android' ? { channelId: CHANNEL } : null,
  })
}
