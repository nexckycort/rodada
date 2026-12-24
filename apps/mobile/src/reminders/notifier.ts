import {
  AndroidImportance,
  cancelAllScheduledNotificationsAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications'
import { Platform } from 'react-native'
import { strings } from '../i18n/strings'
import { usePreferences } from '../settings/preferences'
import { loadReminderSubjects } from '../storage/reminders'
import { createSerialQueue } from '../storage/serial-queue'
import { noticeText } from './notice-text'
import { planReminders } from './plan'

const CHANNEL = 'reminders'

setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
})

const queue = createSerialQueue()

const scheduled: { plan: string | null } = { plan: null }

export const loadNotices = async () =>
  planReminders(
    await loadReminderSubjects(),
    usePreferences.getState().reminders,
    new Date()
  )

export const refreshReminders = () =>
  queue(async () => {
    if (!(await getPermissionsAsync()).granted) return
    const notices = await loadNotices()
    const plan = JSON.stringify(notices)
    if (plan === scheduled.plan) return
    if (Platform.OS === 'android')
      await setNotificationChannelAsync(CHANNEL, {
        name: strings.garage.reminders.channel,
        importance: AndroidImportance.HIGH,
      })
    await cancelAllScheduledNotificationsAsync()
    await Promise.all(
      notices.map((notice) =>
        scheduleNotificationAsync({
          identifier: notice.id,
          content: {
            title: notice.bikeName,
            body: notice.items.map(noticeText).join('\n'),
            data: { bikeId: notice.bikeId },
          },
          trigger: {
            type: SchedulableTriggerInputTypes.DATE,
            date: notice.at,
            channelId: CHANNEL,
          },
        })
      )
    )
    scheduled.plan = plan
  })

export type NotificationAccess = 'granted' | 'askable' | 'blocked'

export const notificationAccess = async (): Promise<NotificationAccess> => {
  const permission = await getPermissionsAsync()
  if (permission.granted) return 'granted'
  return permission.canAskAgain ? 'askable' : 'blocked'
}

export const requestNotificationAccess = async () => {
  await requestPermissionsAsync()
  await refreshReminders()
}
