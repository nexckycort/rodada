import {
  addNotificationResponseReceivedListener,
  cancelScheduledNotificationAsync,
  dismissNotificationAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setNotificationCategoryAsync,
} from 'expo-notifications'
import { CRASH_NOTICES } from './notice-ids'

const CATEGORY = 'crash-alarm'

const FINE = 'crash-fine'

type Texts = Record<
  'countingTitle' | 'countingBody' | 'expiredTitle' | 'expiredBody' | 'fine',
  string
>

export const showNotices = async (texts: Texts, countdownMs: number) => {
  await setNotificationCategoryAsync(CATEGORY, [
    {
      identifier: FINE,
      buttonTitle: texts.fine,
      options: { opensAppToForeground: false },
    },
  ])
  await Promise.all(
    CRASH_NOTICES.map((notice) => {
      const expired = notice.afterMs >= countdownMs
      return scheduleNotificationAsync({
        identifier: notice.id,
        content: {
          title: expired ? texts.expiredTitle : texts.countingTitle,
          body: expired ? texts.expiredBody : texts.countingBody,
          categoryIdentifier: CATEGORY,
          sound: true,
        },
        trigger:
          notice.afterMs === 0
            ? null
            : {
                type: SchedulableTriggerInputTypes.TIME_INTERVAL,
                seconds: notice.afterMs / 1000,
              },
      })
    })
  )
}

export const hideNotices = async () => {
  await Promise.all(
    CRASH_NOTICES.flatMap((notice) => [
      cancelScheduledNotificationAsync(notice.id),
      dismissNotificationAsync(notice.id),
    ])
  )
}

export const onNoticeFine = (listener: () => void) =>
  addNotificationResponseReceivedListener((response) => {
    if (response.actionIdentifier === FINE) listener()
  })
