import { describe, expect, test } from 'bun:test'
import { isDue, nextStep, SEND_EVERY_MS } from './plan'

const share = { id: 'a', url: 'u', expiresAt: 1_000_000, stopping: false }
const recording = { ready: true, status: 'recording' }

describe('isDue', () => {
  test('spaces the positions so the ride does not drain data', () => {
    expect(isDue(share, 100_000, 100_000 + SEND_EVERY_MS - 1)).toBe(false)
    expect(isDue(share, 100_000, 100_000 + SEND_EVERY_MS)).toBe(true)
  })

  test('sends nothing once the rider stops or the link expires', () => {
    expect(isDue({ ...share, stopping: true }, 0, 500_000)).toBe(false)
    expect(isDue(share, 0, share.expiresAt)).toBe(false)
  })
})

describe('nextStep', () => {
  test('keeps sharing while the ride records or is being saved', () => {
    expect(nextStep(share, recording, 0)).toBe('keep')
    expect(nextStep(share, { ready: true, status: 'finishing' }, 0)).toBe(
      'keep'
    )
  })

  test('stops when no ride is recording, but waits for it to be recovered', () => {
    expect(nextStep(share, { ready: true, status: 'idle' }, 0)).toBe('stop')
    expect(nextStep(share, { ready: false, status: 'idle' }, 0)).toBe('keep')
  })

  test('insists on a stop that did not reach the server until it expires', () => {
    const stopping = { ...share, stopping: true }
    expect(nextStep(stopping, recording, 0)).toBe('stop')
    expect(nextStep(stopping, recording, share.expiresAt)).toBe('forget')
  })
})
