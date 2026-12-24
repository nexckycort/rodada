import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Linking } from 'react-native'
import {
  loadNotices,
  type NotificationAccess,
  notificationAccess,
  requestNotificationAccess,
} from './notifier'

export const reminderKeys = {
  all: ['reminders'] as const,
  access: ['reminders', 'access'] as const,
  notices: ['reminders', 'notices'] as const,
}

export const useNotificationAccess = () =>
  useQuery({ queryKey: reminderKeys.access, queryFn: notificationAccess })

export const useNotices = () =>
  useQuery({ queryKey: reminderKeys.notices, queryFn: loadNotices })

export const useEnableNotifications = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (access: NotificationAccess) =>
      access === 'blocked'
        ? Linking.openSettings()
        : requestNotificationAccess(),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: reminderKeys.all }),
  })
}
