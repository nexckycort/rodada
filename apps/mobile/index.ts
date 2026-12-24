// oxlint-disable-next-line import/no-unassigned-import -- the background task must exist before expo-router loads, also in headless relaunches
import './src/recording/task'
// oxlint-disable-next-line import/no-unassigned-import -- expo-router entry point
import 'expo-router/entry'
import { registerAutoRide } from './src/auto-ride/register'
import { registerCar } from './src/car/register'
import { registerCrashDetection } from './src/crash/register'
import { registerGroup } from './src/groups/group-store'
import { registerGuidance } from './src/guidance/guide'
import { hasBackend } from './src/lib/backend'
import { registerLiveShare } from './src/live/live-share'
import { registerRideActivity } from './src/ride-activity/register'
import { registerFollow } from './src/routes/follow-store'
import { registerWidget } from './src/widget/task'

registerWidget()
registerFollow()
registerGuidance()
registerAutoRide()
registerCrashDetection()
registerRideActivity()
registerCar()
if (hasBackend) {
  registerLiveShare()
  registerGroup()
}
