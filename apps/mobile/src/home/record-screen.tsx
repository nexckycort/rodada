import { PermissionsFlow } from '../permissions/permissions-flow'
import { useRecorder } from '../recording/recorder'
import { completeOnboarding, usePreferences } from '../settings/preferences'
import { RecordView } from './record-view'

export function RecordScreen() {
  const onboarded = usePreferences((state) => state.onboarded)
  const recording = useRecorder((state) => state.status !== 'idle')
  if (!onboarded && !recording)
    return <PermissionsFlow onDone={() => void completeOnboarding()} />
  return <RecordView />
}
