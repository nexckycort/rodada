// oxlint-disable-next-line import/no-unassigned-import -- the background task must exist before expo-router loads, also in headless relaunches
import './src/recording/task'
// oxlint-disable-next-line import/no-unassigned-import -- expo-router entry point
import 'expo-router/entry'
import { registerAutoRide } from './src/auto-ride/register'
import { registerCrashDetection } from './src/crash/register'
import { registerGroup } from './src/groups/group-store'
import { hasBackend } from './src/lib/backend'
import { registerLiveShare } from './src/live/live-share'
import { registerRideActivity } from './src/ride-activity/register'
import { registerWidget } from './src/widget/task'

registerWidget()
registerAutoRide()
registerCrashDetection()
registerRideActivity()
if (hasBackend) {
  registerLiveShare()
  registerGroup()
}
