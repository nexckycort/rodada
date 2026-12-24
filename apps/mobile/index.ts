// oxlint-disable-next-line import/no-unassigned-import -- the background task must exist before expo-router loads, also in headless relaunches
import './src/recording/task'
// oxlint-disable-next-line import/no-unassigned-import -- expo-router entry point
import 'expo-router/entry'
import { registerGroup } from './src/groups/group-store'
import { hasBackend } from './src/lib/backend'
import { registerLiveShare } from './src/live/live-share'
import { registerWidget } from './src/widget/task'

registerWidget()
if (hasBackend) {
  registerLiveShare()
  registerGroup()
}
