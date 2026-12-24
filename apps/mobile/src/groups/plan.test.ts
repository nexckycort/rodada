import { describe, expect, test } from 'bun:test'
import {
  isSyncDue,
  type Membership,
  nextStep,
  shareState,
  SYNC_EVERY_MS,
} from './plan'

const membership: Membership = {
  id: 'g',
  me: 'm',
  name: 'Domingo',
  meetingPoint: null,
  code: 'ABCDEFGH',
  url: 'u',
  expiresAt: 1_000_000,
  sharing: true,
  published: true,
  exit: null,
}
const recording = { ready: true, status: 'recording' }
const idle = { ready: true, status: 'idle' }

describe('isSyncDue', () => {
  test('spaces the requests to save battery and data', () => {
    expect(isSyncDue(membership, 1000, 999 + SYNC_EVERY_MS)).toBe(false)
    expect(isSyncDue(membership, 1000, 1000 + SYNC_EVERY_MS)).toBe(true)
  })

  test('asks nothing once I am leaving or the group expired', () => {
    expect(isSyncDue({ ...membership, exit: 'leave' }, 0, 500_000)).toBe(false)
    expect(isSyncDue(membership, 0, membership.expiresAt)).toBe(false)
  })
})

describe('nextStep', () => {
  test('hides me when the ride ends, but not before it is recovered', () => {
    expect(nextStep(membership, recording, 0)).toBe('keep')
    expect(nextStep(membership, { ready: true, status: 'finishing' }, 0)).toBe(
      'keep'
    )
    expect(nextStep(membership, { ready: false, status: 'idle' }, 0)).toBe(
      'keep'
    )
    expect(nextStep(membership, idle, 0)).toBe('hide')
  })

  test('hides me when I stop sharing, until the server knows', () => {
    const stopped = { ...membership, sharing: false }
    expect(nextStep(stopped, recording, 0)).toBe('hide')
    expect(nextStep({ ...stopped, published: false }, recording, 0)).toBe(
      'keep'
    )
  })

  test('insists on leaving until the group expires', () => {
    const leaving = { ...membership, exit: 'leave' } as const
    expect(nextStep(leaving, recording, 0)).toBe('leave')
    expect(nextStep({ ...leaving, exit: 'end' }, idle, 0)).toBe('end')
    expect(nextStep(leaving, recording, leaving.expiresAt)).toBe('forget')
  })
})

describe('shareState', () => {
  const riding = { recording: true, waiting: false }

  test('says honestly whether the group sees me', () => {
    const quiet = { ...membership, published: false }
    expect(shareState(membership, riding)).toBe('on')
    expect(shareState(membership, { ...riding, waiting: true })).toBe('waiting')
    expect(shareState(quiet, { ...riding, recording: false })).toBe('idle')
    expect(shareState({ ...quiet, sharing: false }, riding)).toBe('off')
  })

  test('admits my location is still there until the server erases it', () => {
    expect(shareState({ ...membership, sharing: false }, riding)).toBe(
      'stopping'
    )
    expect(shareState(membership, { ...riding, recording: false })).toBe(
      'stopping'
    )
  })
})
