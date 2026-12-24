import { router } from 'expo-router'
import { useEffect } from 'react'
import { useCrashAlarm } from './alarm'

export function CrashBridge() {
  const active = useCrashAlarm((state) => state.alarm !== null)
  useEffect(() => {
    if (active) router.navigate('/crash')
  }, [active])
  return null
}
