import { describe, expect, test } from 'bun:test'
import { batteryBrandOf, batteryGuideFor } from './battery-guide'

describe('batteryBrandOf', () => {
  test.each([
    ['Xiaomi', 'xiaomi'],
    ['Redmi', 'xiaomi'],
    ['POCO', 'xiaomi'],
    ['samsung', 'samsung'],
    ['HUAWEI', 'huawei'],
    ['HONOR', 'huawei'],
    ['OPPO', 'oppo'],
    ['realme', 'oppo'],
    ['OnePlus', 'oppo'],
    ['vivo', 'vivo'],
    ['motorola', 'motorola'],
    ['Google', 'generic'],
  ] as const)('%s → %s', (manufacturer, brand) => {
    expect(batteryBrandOf(manufacturer)).toBe(brand)
  })

  test('unknown or missing manufacturer falls back to generic', () => {
    expect(batteryBrandOf(null)).toBe('generic')
    expect(batteryBrandOf('  ')).toBe('generic')
  })
})

describe('batteryGuideFor', () => {
  test('Xiaomi asks for autostart before the battery saver', () => {
    const guide = batteryGuideFor('Xiaomi')
    expect(guide.steps.map((step) => step.text)).toEqual([
      'batteryStepXiaomiAutostart',
      'batteryStepXiaomiSaver',
      'batteryStepIgnoreOptimizations',
      'batteryStepXiaomiLock',
    ])
    expect(guide.steps[0]?.intents[0]?.packageName).toBe(
      'com.miui.securitycenter'
    )
  })

  test('Samsung covers unrestricted battery and sleeping apps', () => {
    expect(batteryGuideFor('samsung').steps.map((step) => step.text)).toEqual([
      'batteryStepIgnoreOptimizations',
      'batteryStepAppBattery',
      'batteryStepSamsungSleeping',
    ])
  })

  test('every intent chain ends in a settings screen that always exists', () => {
    const brands = [
      'xiaomi',
      'samsung',
      'huawei',
      'oppo',
      'vivo',
      'motorola',
      'pixel',
    ]
    const lastActions = brands
      .flatMap((brand) => batteryGuideFor(brand).steps)
      .filter((step) => step.intents.length > 0)
      .map((step) => step.intents.at(-1)?.action)
    expect(
      lastActions.every((action) =>
        [
          'android.settings.APPLICATION_DETAILS_SETTINGS',
          'android.intent.action.POWER_USAGE_SUMMARY',
        ].includes(action ?? '')
      )
    ).toBe(true)
  })
})
