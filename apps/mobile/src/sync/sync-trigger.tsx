import { useEffect } from 'react'
import { AppState } from 'react-native'
import { useSession } from '../auth/session'
import { useRecorder } from '../recording/recorder'
import { cancelSync, loadLastSync, requestSync } from './scheduler'

export function SyncTrigger() {
  useEffect(() => {
    void loadLastSync()
    requestSync()
    const stopSession = useSession.subscribe((state, previous) => {
      if (state.user?.id === previous.user?.id) return
      if (state.user) return requestSync()
      cancelSync()
    })
    const stopRecorder = useRecorder.subscribe((state, previous) => {
      if (previous.status === 'finishing' && state.status === 'idle')
        requestSync()
    })
    const appState = AppState.addEventListener('change', (next) => {
      if (next === 'active') requestSync()
    })
    return () => {
      stopSession()
      stopRecorder()
      appState.remove()
    }
  }, [])
  return null
}
