import {
  addNotificationResponseReceivedListener,
  getLastNotificationResponse,
  type NotificationResponse,
} from 'expo-notifications'
import { router } from 'expo-router'
import { useEffect } from 'react'
import { AppState } from 'react-native'
import { queryClient } from '../components/query-client'
import { usePicoYPlacaRules } from '../pico-y-placa/rules-store'
import { usePicoYPlacaSettings } from '../pico-y-placa/settings'
import { useRecorder } from '../recording/recorder'
import { usePreferences } from '../settings/preferences'
import { setActiveBike } from '../storage/bikes'
import { refreshWidget } from '../widget/refresh'
import { refreshReminders } from './notifier'
import { reminderKeys } from './queries'

const LOCAL_DATA = new Set<unknown>(['bikes', 'garage', 'rides'])

const refresh = () => {
  void refreshWidget().catch(() => undefined)
  void refreshReminders()
    .catch(() => undefined)
    .then(() => queryClient.invalidateQueries({ queryKey: reminderKeys.all }))
}

const openNotice = async (response: NotificationResponse) => {
  const data = response.notification.request.content.data
  if (data?.open === 'record')
    return router.navigate({
      pathname: '/record',
      params: typeof data.start === 'string' ? { start: data.start } : {},
    })
  if (data?.open === 'ride' && typeof data.rideId === 'string')
    return router.navigate({
      pathname: '/ride/[id]',
      params: { id: data.rideId },
    })
  if (data?.open === 'group') return router.navigate('/group')
  if (data?.open === 'pico-y-placa') return router.navigate('/pico-y-placa')
  const bikeId = data?.bikeId
  if (typeof bikeId !== 'string') return
  await setActiveBike(bikeId)
  await queryClient.invalidateQueries({ queryKey: ['bikes'] })
  router.navigate('/(tabs)/bike')
}

export function ReminderBridge() {
  useEffect(() => {
    refresh()
    const opened = getLastNotificationResponse()
    if (opened) void openNotice(opened)
    const responses = addNotificationResponseReceivedListener(
      (response) => void openNotice(response)
    )
    const appState = AppState.addEventListener('change', (next) => {
      if (next === 'active') refresh()
    })
    const stopCache = queryClient.getQueryCache().subscribe((event) => {
      if (
        event.type === 'updated' &&
        event.action.type === 'invalidate' &&
        LOCAL_DATA.has(event.query.queryKey[0])
      )
        refresh()
    })
    const stopPreferences = usePreferences.subscribe((state, previous) => {
      if (state.reminders !== previous.reminders) refresh()
    })
    const stopPicoSettings = usePicoYPlacaSettings.subscribe(refresh)
    const stopPicoRules = usePicoYPlacaRules.subscribe(refresh)
    const stopRecorder = useRecorder.subscribe((state, previous) => {
      if (previous.status === 'finishing' && state.status === 'idle') refresh()
    })
    return () => {
      responses.remove()
      appState.remove()
      stopCache()
      stopPreferences()
      stopPicoSettings()
      stopPicoRules()
      stopRecorder()
    }
  }, [])
  return null
}
