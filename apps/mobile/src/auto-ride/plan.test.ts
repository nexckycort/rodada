import { describe, expect, test } from 'bun:test'
import {
  type Access,
  canContinue,
  missingAccess,
  notARide,
  planExit,
} from './plan'

const MINUTE = 60_000

const leaving = {
  speedMps: 12,
  recording: false,
  quietUntil: 0,
  now: 100 * MINUTE,
  mode: 'ask',
} as const

describe('planExit', () => {
  test('asks or starts when the phone leaves at vehicle speed', () => {
    expect(planExit(leaving).step).toBe('ask')
    expect(planExit({ ...leaving, mode: 'alone' }).step).toBe('alone')
  })

  test('walking away only moves the fence', () => {
    expect(planExit({ ...leaving, speedMps: 1.5 })).toEqual({
      step: 'wait',
      radiusM: 200,
    })
    expect(planExit({ ...leaving, speedMps: null }).step).toBe('wait')
  })

  test('stays quiet while recording or after a dismissal, with a wide fence', () => {
    expect(planExit({ ...leaving, recording: true })).toEqual({
      step: 'wait',
      radiusM: 1000,
    })
    expect(
      planExit({ ...leaving, quietUntil: leaving.now + MINUTE }).step
    ).toBe('wait')
  })
})

test('a tap discards a ride that just began and saves a long one', () => {
  expect(notARide(0, 9 * MINUTE)).toBe('discard')
  expect(notARide(0, 11 * MINUTE)).toBe('finish')
})

test('only the ride that ended alone can continue, and not days later', () => {
  const ended = { rideId: 'a', endedAt: 0 }
  expect(canContinue(ended, 'a', 60 * MINUTE)).toBe(true)
  expect(canContinue(ended, 'b', 60 * MINUTE)).toBe(false)
  expect(canContinue(ended, 'a', 13 * 60 * MINUTE)).toBe(false)
  expect(canContinue(null, 'a', 0)).toBe(false)
})

describe('missingAccess', () => {
  const none: Access = {
    location: 'askable',
    motion: 'askable',
    background: 'askable',
    notifications: 'askable',
  }

  test('asking on Android never needs the location in the background', () => {
    expect(missingAccess(none, 'android', 'ask')).toEqual([
      'motion',
      'notifications',
    ])
  })

  test('starting alone does', () => {
    expect(missingAccess(none, 'android', 'alone')).toEqual([
      'location',
      'motion',
      'background',
      'notifications',
    ])
  })

  test('iPhone has no motion step', () => {
    expect(missingAccess(none, 'ios', 'ask')).toEqual([
      'location',
      'background',
      'notifications',
    ])
  })

  test('nothing is missing once granted', () => {
    const all: Access = {
      location: 'granted',
      motion: 'granted',
      background: 'granted',
      notifications: 'granted',
    }
    expect(missingAccess(all, 'android', 'alone')).toEqual([])
  })
})
