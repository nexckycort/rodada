import { PermissionsFlow } from '../permissions/permissions-flow'
import { completeOnboarding, usePreferences } from '../settings/preferences'
import { RecordView } from './record-view'

export function RecordScreen() {
  const onboarded = usePreferences((state) => state.onboarded)
  if (!onboarded)
    return <PermissionsFlow onDone={() => void completeOnboarding()} />
  return <RecordView />
}
