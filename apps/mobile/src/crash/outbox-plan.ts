import { Schema } from 'effect'

const HOUR = 3_600_000

export const GIVE_UP_AFTER_MS = 6 * HOUR

export const RETRY_EVERY_MS = 20_000

export const PendingAlert = Schema.Struct({
  id: Schema.String,
  emails: Schema.Array(Schema.String),
  language: Schema.Literals(['es', 'en']),
  happenedAt: Schema.Number,
  position: Schema.NullOr(
    Schema.Struct({
      lat: Schema.Number,
      lon: Schema.Number,
      at: Schema.Number,
    })
  ),
  step: Schema.Literals(['alert', 'clear']),
  tried: Schema.Boolean,
})
export type PendingAlert = typeof PendingAlert.Type

export type Delivery =
  | 'none'
  | 'sending'
  | 'retrying'
  | 'signedOut'
  | 'sent'
  | 'partial'
  | 'refused'

export type SendFailure =
  | 'offline'
  | 'failed'
  | 'unauthorized'
  | 'missing'
  | 'invalid'
  | 'refused'

export type SendResult =
  | { readonly receipt: { sent: number; limited: number; failed: number } }
  | { readonly failure: SendFailure }

export const afterSend = (
  result: SendResult
): { readonly delivery: Delivery; readonly done: boolean } => {
  if ('receipt' in result) {
    if (result.receipt.failed > 0) return { delivery: 'partial', done: false }
    if (result.receipt.sent === 0) return { delivery: 'refused', done: true }
    return {
      delivery: result.receipt.limited > 0 ? 'partial' : 'sent',
      done: true,
    }
  }
  if (result.failure === 'unauthorized')
    return { delivery: 'signedOut', done: false }
  if (result.failure === 'offline' || result.failure === 'failed')
    return { delivery: 'retrying', done: false }
  return { delivery: 'refused', done: true }
}

export const isExpired = (alert: PendingAlert, now: number) =>
  now - alert.happenedAt > GIVE_UP_AFTER_MS

export const cleared = (alert: PendingAlert): PendingAlert | null =>
  alert.tried ? { ...alert, step: 'clear' } : null
