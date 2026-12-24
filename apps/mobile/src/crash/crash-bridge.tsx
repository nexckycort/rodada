import { router } from 'expo-router'
import { useEffect } from 'react'
import { isRinging, useCrashAlarm } from './alarm'

export function CrashBridge() {
  const ringing = useCrashAlarm(isRinging)
  useEffect(() => {
    if (ringing) router.navigate('/crash')
  }, [ringing])
  return null
}
