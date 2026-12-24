import { Option, Predicate, Schema } from 'effect'
import { AppState } from 'react-native'
import { create } from 'zustand'
import { api } from '../lib/api'
import { onSamples } from '../recording/bus'
import { getKv, setKv } from '../storage/db'
import { classifyError } from '../sync/errors'
import {
  afterSend,
  cleared,
  type Delivery,
  isExpired,
  PendingAlert,
  RETRY_EVERY_MS,
  type SendResult,
} from './outbox-plan'

const OUTBOX_KEY = 'crash.outbox'

const REFUSALS = ['EmergencyLimitReached', 'EmergencyTooOld']

const decodePending = Schema.decodeUnknownOption(
  Schema.fromJsonString(PendingAlert)
)

export const useDelivery = create(() => ({ delivery: 'none' as Delivery }))

const outbox: {
  pending: PendingAlert | null
  busy: boolean
  settled: boolean
  lastTryAt: number
} = { pending: null, busy: false, settled: false, lastTryAt: 0 }

export const registerCrashOutbox = () => {
  void load().catch(() => undefined)
  onSamples(retry)
  AppState.addEventListener('change', (next) => {
    if (next === 'active') retry()
  })
}

export const sendAlert = async (
  alert: Omit<PendingAlert, 'step' | 'tried'>
) => {
  await keep({ ...alert, step: 'alert', tried: false })
  await flush()
}

export const sendAllClear = async () => {
  if (outbox.pending === null) return
  await keep(cleared(outbox.pending))
  await flush()
}

const load = async () => {
  const saved = await getKv(OUTBOX_KEY)
  if (saved === null || outbox.pending !== null) return
  outbox.pending = Option.getOrNull(decodePending(saved))
  await flush()
}

const keep = async (pending: PendingAlert | null) => {
  outbox.pending = pending
  outbox.settled = false
  await setKv(OUTBOX_KEY, pending && JSON.stringify(pending)).catch(
    () => undefined
  )
}

const retry = () => {
  if (outbox.pending === null || outbox.settled) return
  if (Date.now() - outbox.lastTryAt >= RETRY_EVERY_MS) void flush()
}

const flush = async (): Promise<void> => {
  const alert = outbox.pending
  if (alert === null || outbox.busy) return
  if (isExpired(alert, Date.now())) return keep(null)
  outbox.busy = true
  outbox.lastTryAt = Date.now()
  if (alert.step === 'alert') useDelivery.setState({ delivery: 'sending' })
  outbox.pending = { ...alert, tried: true }
  const outcome = afterSend(await send(alert))
  outbox.busy = false
  const current = outbox.pending
  if (current === null) return
  if (current.step !== alert.step) return flush()
  if (alert.step === 'alert')
    useDelivery.setState({ delivery: outcome.delivery })
  if (alert.step === 'clear' && outcome.done) return keep(null)
  await keep(current)
  outbox.settled = outcome.done
}

const send = (alert: PendingAlert): Promise<SendResult> => {
  const request =
    alert.step === 'alert'
      ? api.emergency.alert.request({
          params: { id: alert.id },
          payload: {
            emails: alert.emails,
            language: alert.language,
            happenedAt: Math.round(alert.happenedAt),
            position: alert.position && {
              ...alert.position,
              at: Math.round(alert.position.at),
            },
          },
        })
      : api.emergency.allClear.request({
          params: { id: alert.id },
          payload: { emails: alert.emails, language: alert.language },
        })
  return request.then(
    (receipt) => ({ receipt }),
    (error: unknown) => ({
      failure: REFUSALS.some((tag) => Predicate.isTagged(error, tag))
        ? 'refused'
        : classifyError(error),
    })
  )
}
