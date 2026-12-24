import type { FollowEvent } from '@rodada/core'
import {
  AndroidImportance,
  dismissNotificationAsync,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
} from 'expo-notifications'
import { Platform, Vibration } from 'react-native'
import { strings } from '../i18n/strings'

const CHANNEL = 'route-alerts'

const NOTICE = 'route-alert'

const VIBRATION: Record<FollowEvent, number[]> = {
  joined: [0, 150],
  left: [0, 400, 200, 400, 200, 400],
  returned: [0, 150, 120, 150],
  wrongWay: [0, 400, 200, 400, 200, 400],
  arrived: [0, 600],
}

const channel: { ready: Promise<unknown> | null } = { ready: null }

export const announce = async (event: FollowEvent, routeName: string) => {
  Vibration.vibrate(VIBRATION[event])
  channel.ready ??=
    Platform.OS === 'android'
      ? setNotificationChannelAsync(CHANNEL, {
          name: strings.routes.alerts.channel,
          importance: AndroidImportance.HIGH,
          vibrationPattern: [0, 400, 200, 400],
        })
      : Promise.resolve()
  await channel.ready
  await scheduleNotificationAsync({
    identifier: NOTICE,
    content: {
      title: strings.routes.alerts[event],
      body: routeName,
      sound: 'default',
      data: { open: 'record' },
    },
    trigger: { channelId: CHANNEL },
  })
}

export const clearAnnouncement = () => dismissNotificationAsync(NOTICE)
