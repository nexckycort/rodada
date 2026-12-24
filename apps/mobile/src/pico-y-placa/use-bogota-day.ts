import { bogotaDay } from '@rodada/core'
import { useSyncExternalStore } from 'react'
import { AppState } from 'react-native'

const EVERY_MS = 30_000

const subscribe = (listener: () => void) => {
  const timer = setInterval(listener, EVERY_MS)
  const appState = AppState.addEventListener('change', listener)
  return () => {
    clearInterval(timer)
    appState.remove()
  }
}

const currentDay = () => bogotaDay(new Date())

export const useBogotaDay = () => useSyncExternalStore(subscribe, currentDay)
