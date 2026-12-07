import * as Battery from 'expo-battery'
import Constants from 'expo-constants'
import * as IntentLauncher from 'expo-intent-launcher'
import * as Location from 'expo-location'
import { Linking, PermissionsAndroid, Platform } from 'react-native'
import type { SettingsIntent } from './battery-guide'
import type { PermissionGrant, PermissionSnapshot } from './steps'

const NOTIFICATIONS_API_LEVEL = 33

export const readPermissions = async (): Promise<PermissionSnapshot> => ({
  location: grantOf(await Location.getForegroundPermissionsAsync()),
  background: grantOf(await Location.getBackgroundPermissionsAsync()),
  notifications: await notificationGrant(),
  batteryOptimized: await isBatteryOptimized(),
})

const grantOf = (response: Location.LocationPermissionResponse) => ({
  granted: response.granted,
  canAskAgain: response.canAskAgain,
})

const needsNotificationPermission = () =>
  Platform.OS === 'android' && Platform.Version >= NOTIFICATIONS_API_LEVEL

const notificationGrant = async (): Promise<PermissionGrant> => {
  if (!needsNotificationPermission())
    return { granted: true, canAskAgain: true }
  const granted = await PermissionsAndroid.check(
    PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
  )
  return { granted, canAskAgain: true }
}

export const requestLocation = async () =>
  grantOf(await Location.requestForegroundPermissionsAsync())

export const requestBackgroundLocation = async () =>
  grantOf(await Location.requestBackgroundPermissionsAsync())

export const requestNotifications = async (): Promise<PermissionGrant> => {
  if (!needsNotificationPermission())
    return { granted: true, canAskAgain: true }
  const result = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
  )
  return {
    granted: result === PermissionsAndroid.RESULTS.GRANTED,
    canAskAgain: result !== PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN,
  }
}

export const isBatteryOptimized = () =>
  Platform.OS === 'android'
    ? Battery.isBatteryOptimizationEnabledAsync().catch(() => true)
    : Promise.resolve(false)

export const openAppSettings = () => Linking.openSettings()

export const openSettingsIntent = (intents: readonly SettingsIntent[]) =>
  intents.reduce<Promise<boolean>>(
    (previous, intent) => previous.then((opened) => opened || launch(intent)),
    Promise.resolve(false)
  )

const launch = async (intent: SettingsIntent) => {
  const appPackage = Constants.expoConfig?.android?.package
  if (intent.withAppPackage && !appPackage) return false
  return IntentLauncher.startActivityAsync(intent.action, {
    packageName: intent.packageName,
    className: intent.className,
    data: intent.withAppPackage ? `package:${appPackage}` : undefined,
  })
    .then(() => true)
    .catch(() => false)
}
