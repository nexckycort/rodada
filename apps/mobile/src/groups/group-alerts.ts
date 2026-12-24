import type { GroupAlert } from '@rodada/core'
import {
  AndroidImportance,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
} from 'expo-notifications'
import { Platform } from 'react-native'
import { formatDistance, formatDuration } from '../i18n/format'
import { locale, strings } from '../i18n/strings'
import { usePreferences } from '../settings/preferences'

const CHANNEL = 'group-alerts'

export const notifyRider = (alert: GroupAlert) =>
  notify(
    `group-${alert.kind}-${alert.id}`,
    alertText(alert),
    strings.groups.alerts.body
  )

export const notifyGone = (name: string) =>
  notify('group-gone', strings.groups.gone(name), strings.groups.goneBody)

const alertText = (alert: GroupAlert) =>
  alert.kind === 'stopped'
    ? strings.groups.alerts.stopped(alert.name, formatDuration(alert.forS))
    : strings.groups.alerts.behind(
        alert.name,
        formatDistance(alert.distanceM, locale, usePreferences.getState().units)
      )

const notify = async (identifier: string, title: string, body: string) => {
  if (Platform.OS === 'android')
    await setNotificationChannelAsync(CHANNEL, {
      name: strings.groups.alerts.channel,
      importance: AndroidImportance.HIGH,
    })
  await scheduleNotificationAsync({
    identifier,
    content: { title, body, data: { open: 'group' } },
    trigger: Platform.OS === 'android' ? { channelId: CHANNEL } : null,
  })
}
