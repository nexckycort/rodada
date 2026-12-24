import { hasBackend } from '../lib/backend'
import { registerCrashAlarm } from './alarm'
import { registerCrashOutbox } from './outbox'
import { registerCrashWatch } from './watch'

export const registerCrashDetection = () => {
  registerCrashAlarm()
  registerCrashWatch()
  if (hasBackend) registerCrashOutbox()
}
