import { expect, test } from 'bun:test'
import { needsSettings, pendingSteps } from './steps'

const granted = { granted: true, canAskAgain: true }
const denied = { granted: false, canAskAgain: true }

test('asks for everything missing, in order', () => {
  expect(
    pendingSteps(
      {
        location: denied,
        background: denied,
        notifications: denied,
        batteryOptimized: true,
      },
      'android'
    )
  ).toEqual(['location', 'background', 'notifications', 'battery'])
})

test('iOS never shows the battery guide', () => {
  expect(
    pendingSteps(
      {
        location: granted,
        background: granted,
        notifications: granted,
        batteryOptimized: true,
      },
      'ios'
    )
  ).toEqual([])
})

test('a permanently denied permission needs the settings screen', () => {
  expect(needsSettings({ granted: false, canAskAgain: false })).toBe(true)
  expect(needsSettings(denied)).toBe(false)
})
