import {
  followTestDrive,
  isTestDrive,
  setTestDrive,
  stopFollowing,
  useFollow,
} from '../routes/follow-store'
import { TEST_SPEED_MPS, testSample } from './test-sample'

const TICK_MS = 1000

export const startTestDrive = () => {
  if (isTestDrive()) return
  setTestDrive(true)
  const drive = { since: 0, alongM: 0 }
  const timer = setInterval(() => {
    if (!isTestDrive()) {
      clearInterval(timer)
      return
    }
    const { session } = useFollow.getState()
    if (session === null || session.progress.phase === 'arrived') return
    if (session.since !== drive.since) {
      drive.since = session.since
      drive.alongM = 0
    }
    drive.alongM += TEST_SPEED_MPS
    const sample = testSample(session.line, drive.alongM, Date.now())
    if (sample !== null) void followTestDrive(sample).catch(() => undefined)
  }, TICK_MS)
}

export const stopTestDrive = async () => {
  if (!isTestDrive()) return
  setTestDrive(false)
  await stopFollowing()
}
