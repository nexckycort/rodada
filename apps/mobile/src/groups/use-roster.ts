import { useIsFocused } from 'expo-router'
import { useEffect, useState } from 'react'
import { AppState } from 'react-native'
import { useRecorder } from '../recording/recorder'
import { syncGroup, useGroup } from './group-store'
import { shareState } from './plan'
import { rosterRows } from './roster'

const PULSE_MS = 5000

const usePulse = () => {
  const [now, setNow] = useState(Date.now)
  const focused = useIsFocused()
  const inGroup = useGroup((state) => state.membership !== null)
  useEffect(() => {
    if (!focused || !inGroup) return undefined
    const pulse = () => {
      setNow(Date.now())
      if (AppState.currentState === 'active') void syncGroup()
    }
    pulse()
    const timer = setInterval(pulse, PULSE_MS)
    return () => clearInterval(timer)
  }, [focused, inGroup])
  return now
}

export const useRoster = () => {
  const now = usePulse()
  const me = useGroup((state) => state.membership?.me ?? null)
  const members = useGroup((state) => state.members)
  const receivedAt = useGroup((state) => state.receivedAt)
  const own = useRecorder((state) => state.lastSample)
  const elapsedS = Math.max(0, Math.round((now - receivedAt) / 1000))
  return me === null ? [] : rosterRows(members, me, own, elapsedS)
}

export const useShareState = () => {
  const membership = useGroup((state) => state.membership)
  const waiting = useGroup((state) => state.waiting)
  const recording = useRecorder((state) => state.status !== 'idle')
  return membership && shareState(membership, { recording, waiting })
}
