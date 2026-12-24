import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect } from 'react'
import { Alert } from 'react-native'
import { strings } from '../i18n/strings'
import { useRecorder } from '../recording/recorder'
import { redeemStart } from './watch'

const startOnce = async (ticket: string) => {
  if (!(await redeemStart(ticket))) return
  if (useRecorder.getState().status !== 'idle') return
  await useRecorder.getState().start()
}

export function StartFromNotice() {
  const { start } = useLocalSearchParams<{ start?: string }>()
  const { setParams } = useRouter()
  const ready = useRecorder((state) => state.ready)
  useEffect(() => {
    if (!ready || start === undefined) return
    setParams({ start: undefined })
    void startOnce(start).catch(() =>
      Alert.alert(strings.rides.record.startError)
    )
  }, [ready, start, setParams])
  return null
}
