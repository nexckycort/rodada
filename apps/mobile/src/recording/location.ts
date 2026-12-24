import type { RecorderPhase } from '@rodada/core'
import { themes } from '@rodada/theme'
import * as Location from 'expo-location'
import { strings } from '../i18n/strings'
import { serviceHold } from './service-hold'
import { stopWatching } from './watchdog'

export const RECORDING_TASK = 'rodada-recording'

const NOTIFICATION_BODY = {
  moving: strings.recording.notificationMoving,
  autoPaused: strings.recording.notificationAutoPaused,
  paused: strings.recording.notificationPaused,
} as const

export const startLocationUpdates = (phase: RecorderPhase) =>
  Location.startLocationUpdatesAsync(RECORDING_TASK, {
    accuracy: Location.Accuracy.BestForNavigation,
    timeInterval: 1000,
    distanceInterval: 0,
    pausesUpdatesAutomatically: false,
    activityType: Location.ActivityType.OtherNavigation,
    showsBackgroundLocationIndicator: true,
    ...(serviceHold.active
      ? {}
      : {
          foregroundService: {
            notificationTitle: strings.recording.notificationTitle,
            notificationBody: NOTIFICATION_BODY[phase],
            notificationColor: themes.light.primary,
            killServiceOnDestroy: false,
          },
        }),
  })

export const isRecordingTaskRunning = () =>
  Location.hasStartedLocationUpdatesAsync(RECORDING_TASK).catch(() => false)

export const stopLocationUpdates = async () => {
  if (await isRecordingTaskRunning())
    await Location.stopLocationUpdatesAsync(RECORDING_TASK)
  await stopWatching().catch(() => undefined)
}

export const canTrackLocation = async () =>
  (await Location.getForegroundPermissionsAsync()).granted

export const requestTrackingPermission = async () => {
  const current = await Location.getForegroundPermissionsAsync()
  if (current.granted) return true
  if (!current.canAskAgain) return false
  return (await Location.requestForegroundPermissionsAsync()).granted
}
