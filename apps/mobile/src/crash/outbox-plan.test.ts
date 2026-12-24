import { describe, expect, test } from 'bun:test'
import {
  afterSend,
  cleared,
  GIVE_UP_AFTER_MS,
  isExpired,
  type PendingAlert,
} from './outbox-plan'

const alert: PendingAlert = {
  id: 'a',
  emails: ['mama@rodada.test'],
  language: 'es',
  happenedAt: 1000,
  position: null,
  step: 'alert',
  tried: false,
}

describe('afterSend', () => {
  test('says sent only when the server wrote to everyone', () => {
    const receipt = { sent: 2, limited: 0, failed: 0 }
    expect(afterSend({ receipt })).toEqual({ delivery: 'sent', done: true })
    expect(afterSend({ receipt: { ...receipt, failed: 1 } })).toEqual({
      delivery: 'partial',
      done: false,
    })
    expect(
      afterSend({ receipt: { sent: 0, limited: 1, failed: 0 } }).delivery
    ).toBe('refused')
  })

  test('keeps trying without signal, not when the server says no', () => {
    expect(afterSend({ failure: 'offline' }).done).toBe(false)
    expect(afterSend({ failure: 'unauthorized' }).done).toBe(false)
    expect(afterSend({ failure: 'refused' }).done).toBe(true)
  })
})

test('nobody hears "all is well" if the alert never left the phone', () => {
  expect(cleared(alert)).toBeNull()
  expect(cleared({ ...alert, tried: true })?.step).toBe('clear')
})

test('an old alert is not sent hours later', () => {
  expect(isExpired(alert, 1000 + GIVE_UP_AFTER_MS)).toBe(false)
  expect(isExpired(alert, 1001 + GIVE_UP_AFTER_MS)).toBe(true)
})
