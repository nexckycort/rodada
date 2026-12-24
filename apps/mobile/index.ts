// oxlint-disable-next-line import/no-unassigned-import -- the background task must exist before expo-router loads, also in headless relaunches
import './src/recording/task'
// oxlint-disable-next-line import/no-unassigned-import -- expo-router entry point
import 'expo-router/entry'
import { registerGuidance } from './src/guidance/guide'
import { hasBackend } from './src/lib/backend'
import { registerLiveShare } from './src/live/live-share'
import { registerFollow } from './src/routes/follow-store'
import { registerWidget } from './src/widget/task'

registerWidget()
registerFollow()
registerGuidance()
if (hasBackend) registerLiveShare()
