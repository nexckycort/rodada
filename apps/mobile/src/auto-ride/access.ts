import * as Location from 'expo-location'
import { Linking, PermissionsAndroid, Platform } from 'react-native'
import {
  notificationAccess,
  requestNotificationAccess,
} from '../reminders/notifier'
import type { Access, AccessStep } from './plan'

const MOTION_API_LEVEL = 29

const MOTION = PermissionsAndroid.PERMISSIONS.ACTIVITY_RECOGNITION

const asksForMotion = () =>
  Platform.OS === 'android' && Platform.Version >= MOTION_API_LEVEL

export const readAccess = async (): Promise<Access> => ({
  location: grantOf(await Location.getForegroundPermissionsAsync()),
  motion:
    !asksForMotion() || (await PermissionsAndroid.check(MOTION))
      ? 'granted'
      : 'askable',
  background: grantOf(await Location.getBackgroundPermissionsAsync()),
  notifications: await notificationAccess(),
})

const grantOf = (response: Location.LocationPermissionResponse) => {
  if (response.granted) return 'granted'
  return response.canAskAgain ? 'askable' : 'blocked'
}

const REQUESTS: Record<AccessStep, () => Promise<'asked' | 'blocked'>> = {
  location: async () =>
    settled(await Location.requestForegroundPermissionsAsync()),
  motion: async () =>
    (await PermissionsAndroid.request(MOTION)) ===
    PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN
      ? 'blocked'
      : 'asked',
  background: async () =>
    settled(await Location.requestBackgroundPermissionsAsync()),
  notifications: async () => {
    await requestNotificationAccess()
    return 'asked'
  },
}

const settled = (response: Location.LocationPermissionResponse) =>
  response.granted || response.canAskAgain ? 'asked' : 'blocked'

export const requestAccess = async (step: AccessStep, access: Access) => {
  if (access[step] === 'blocked') return Linking.openSettings()
  if ((await REQUESTS[step]()) === 'blocked') await Linking.openSettings()
}
