import { expireSession, useSession } from '../auth/session'
import { queryClient } from '../components/query-client'
import { getKv, setKv } from '../storage/db'
import { LAST_SYNC_KEY } from '../storage/sync'
import { backoffDelay } from './backoff'
import { runSync } from './engine'
import type { SyncResult } from './plan'
import { pendingKey } from './queries'
import { useSyncStatus } from './status'

const runner: {
  running: boolean
  again: boolean
  attempt: number
  timer: ReturnType<typeof setTimeout> | null
} = { running: false, again: false, attempt: 0, timer: null }

export const requestSync = () => {
  const user = useSession.getState().user
  if (!user) return
  if (runner.running) {
    runner.again = true
    return
  }
  void drain(user.id)
}

export const cancelSync = () => {
  if (runner.timer) clearTimeout(runner.timer)
  runner.timer = null
  runner.attempt = 0
  runner.again = false
  useSyncStatus.setState({ phase: 'idle' })
}

export const loadLastSync = async () => {
  const saved = await getKv(LAST_SYNC_KEY)
  useSyncStatus.setState({
    lastSyncedAt: saved === null ? null : Number(saved),
  })
}

const drain = async (userId: string) => {
  if (runner.timer) clearTimeout(runner.timer)
  runner.timer = null
  runner.running = true
  useSyncStatus.setState({ phase: 'syncing' })
  const result = await runSync(userId).catch((): SyncResult => 'failed')
  runner.running = false
  await settle(result)
  ;[pendingKey, ['bikes'], ['garage'], ['rides']].forEach(
    (queryKey) => void queryClient.invalidateQueries({ queryKey })
  )
  if (!runner.again) return
  runner.again = false
  requestSync()
}

const settle = async (result: SyncResult) => {
  if (result === 'unauthorized') {
    cancelSync()
    return expireSession()
  }
  if (result === 'done') {
    const now = Date.now()
    runner.attempt = 0
    useSyncStatus.setState({ phase: 'idle', lastSyncedAt: now })
    return setKv(LAST_SYNC_KEY, String(now))
  }
  useSyncStatus.setState({ phase: result === 'offline' ? 'offline' : 'error' })
  runner.timer = setTimeout(
    requestSync,
    backoffDelay(runner.attempt, Math.random)
  )
  runner.attempt += 1
}
