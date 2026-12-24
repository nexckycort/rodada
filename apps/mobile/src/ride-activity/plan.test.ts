import { describe, expect, test } from 'bun:test'
import { SILENT_AFTER_MS } from '../recording/watch-plan'
import {
  ALIVE_EVERY_MS,
  canReopen,
  DISTANCE_EVERY_MS,
  glanceOf,
  shouldSend,
  staleAt,
  SYSTEM_LIMIT_MS,
} from './plan'

const sent = {
  status: 'moving',
  distance: '1,00 km',
  seenAt: 1_000_000,
  sentAt: 1_000_000,
} as const

describe('glanceOf', () => {
  test('counts from the start until the first position arrives', () => {
    const state = { phase: 'moving', gpsLost: false, lastSample: null } as const
    expect(glanceOf(state, 500, '0,00 km').seenAt).toBe(500)
    expect(
      glanceOf({ ...state, lastSample: { t: 900 } }, 500, '0,00 km').seenAt
    ).toBe(900)
  })

  test('says there is no GPS over any other status', () => {
    const state = { phase: 'paused', gpsLost: true, lastSample: null } as const
    expect(glanceOf(state, 0, '').status).toBe('noGps')
  })
})

describe('shouldSend', () => {
  test('tells a status change at once', () => {
    expect(
      shouldSend(sent, { ...sent, status: 'autoPaused' }, sent.sentAt + 1)
    ).toBe(true)
  })

  test('spaces the distance to save battery', () => {
    const next = { ...sent, distance: '1,01 km' }
    expect(shouldSend(sent, next, sent.sentAt + DISTANCE_EVERY_MS - 1)).toBe(
      false
    )
    expect(shouldSend(sent, next, sent.sentAt + DISTANCE_EVERY_MS)).toBe(true)
  })

  test('sends nothing while standing still, except a sign of life', () => {
    const at = (ms: number) => ({ ...sent, seenAt: sent.seenAt + ms })
    expect(shouldSend(sent, at(ALIVE_EVERY_MS - 1), Infinity)).toBe(false)
    expect(shouldSend(sent, at(ALIVE_EVERY_MS), Infinity)).toBe(true)
  })

  test('goes stale only if the app stops receiving positions', () => {
    expect(staleAt(sent)).toBe(sent.seenAt + SILENT_AFTER_MS)
    expect(ALIVE_EVERY_MS).toBeLessThan(SILENT_AFTER_MS)
  })
})

describe('canReopen', () => {
  test('respects a rider who swiped it away', () => {
    expect(canReopen(0, SYSTEM_LIMIT_MS - 1)).toBe(false)
  })

  test('comes back after the system limit or if it never opened', () => {
    expect(canReopen(0, SYSTEM_LIMIT_MS)).toBe(true)
    expect(canReopen(null, 0)).toBe(true)
  })
})
