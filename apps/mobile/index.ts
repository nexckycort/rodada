// oxlint-disable-next-line import/no-unassigned-import -- the background task must exist before expo-router loads, also in headless relaunches
import './src/recording/task'
// oxlint-disable-next-line import/no-unassigned-import -- expo-router entry point
import 'expo-router/entry'
import { registerWidget } from './src/widget/task'

registerWidget()
