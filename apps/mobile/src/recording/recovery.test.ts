import { expect, test } from 'bun:test'
import { recoveryPlan } from './recovery'

test('no ride and no task: nothing to do', () => {
  expect(
    recoveryPlan({ hasActiveRide: false, taskRunning: false, canTrack: true })
  ).toBe('idle')
})

test('a task without a ride is stopped so it does not drain the battery', () => {
  expect(
    recoveryPlan({ hasActiveRide: false, taskRunning: true, canTrack: true })
  ).toBe('stopOrphanTask')
})

test('the system killed the service: resume and restart GPS', () => {
  expect(
    recoveryPlan({ hasActiveRide: true, taskRunning: false, canTrack: true })
  ).toBe('resumeAndRestartTask')
})

test('the service survived: only the store is restored', () => {
  expect(
    recoveryPlan({ hasActiveRide: true, taskRunning: true, canTrack: true })
  ).toBe('resume')
})

test('permission revoked: resume without GPS instead of losing the ride', () => {
  expect(
    recoveryPlan({ hasActiveRide: true, taskRunning: false, canTrack: false })
  ).toBe('resume')
})
