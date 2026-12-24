import { useEffect } from 'react'
import { AppState } from 'react-native'
import { useSession } from '../auth/session'
import { queryClient } from '../components/query-client'
import { resumeGroup } from '../groups/group-store'
import { resumeLiveShare } from '../live/live-share'
import { useRecorder } from '../recording/recorder'
import { cancelSync, loadLastSync, requestSync } from './scheduler'

export function SyncTrigger() {
  useEffect(() => {
    void loadLastSync()
    requestSync()
    const stopSession = useSession.subscribe((state, previous) => {
      if (state.user?.id === previous.user?.id) return
      if (!state.user) return cancelSync()
      void resumeLiveShare()
      void resumeGroup()
      requestSync()
    })
    const stopRecorder = useRecorder.subscribe((state, previous) => {
      if (previous.status === 'finishing' && state.status === 'idle')
        requestSync()
    })
    const stopMutations = queryClient.getMutationCache().subscribe((event) => {
      if (event.type === 'updated' && event.action.type === 'success')
        requestSync()
    })
    const appState = AppState.addEventListener('change', (next) => {
      if (next === 'active') requestSync()
    })
    return () => {
      stopSession()
      stopRecorder()
      stopMutations()
      appState.remove()
    }
  }, [])
  return null
}
