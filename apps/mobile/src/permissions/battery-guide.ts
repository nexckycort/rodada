import type { Strings } from '@rodada/i18n'

export type BatteryBrand =
  | 'xiaomi'
  | 'samsung'
  | 'huawei'
  | 'oppo'
  | 'vivo'
  | 'motorola'
  | 'generic'

export type SettingsIntent = {
  readonly action: string
  readonly packageName?: string
  readonly className?: string
  readonly withAppPackage?: boolean
}

export type BatteryStepText = Extract<
  keyof Strings['onboarding'],
  `batteryStep${string}`
>

export type BatteryStep = {
  readonly text: BatteryStepText
  readonly intents: readonly SettingsIntent[]
}

export type BrandBatteryGuide = {
  readonly brand: BatteryBrand
  readonly steps: readonly BatteryStep[]
  readonly helpUrl: string
}

const APP_DETAILS: SettingsIntent = {
  action: 'android.settings.APPLICATION_DETAILS_SETTINGS',
  withAppPackage: true,
}

const IGNORE_OPTIMIZATIONS: BatteryStep = {
  text: 'batteryStepIgnoreOptimizations',
  intents: [
    {
      action: 'android.settings.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
      withAppPackage: true,
    },
    { action: 'android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS' },
    APP_DETAILS,
  ],
}

const APP_BATTERY: BatteryStep = {
  text: 'batteryStepAppBattery',
  intents: [APP_DETAILS],
}

const component = (packageName: string, className: string): SettingsIntent => ({
  action: 'android.intent.action.MAIN',
  packageName,
  className,
})

const GUIDES: Record<BatteryBrand, Omit<BrandBatteryGuide, 'brand'>> = {
  xiaomi: {
    helpUrl: 'https://dontkillmyapp.com/xiaomi',
    steps: [
      {
        text: 'batteryStepXiaomiAutostart',
        intents: [
          component(
            'com.miui.securitycenter',
            'com.miui.permcenter.autostart.AutoStartManagementActivity'
          ),
          APP_DETAILS,
        ],
      },
      {
        text: 'batteryStepXiaomiSaver',
        intents: [
          component(
            'com.miui.powerkeeper',
            'com.miui.powerkeeper.ui.HiddenAppsConfigActivity'
          ),
          APP_DETAILS,
        ],
      },
      IGNORE_OPTIMIZATIONS,
      { text: 'batteryStepXiaomiLock', intents: [] },
    ],
  },
  samsung: {
    helpUrl: 'https://dontkillmyapp.com/samsung',
    steps: [
      IGNORE_OPTIMIZATIONS,
      APP_BATTERY,
      {
        text: 'batteryStepSamsungSleeping',
        intents: [
          component(
            'com.samsung.android.lool',
            'com.samsung.android.sm.battery.ui.BatteryActivity'
          ),
          component(
            'com.samsung.android.lool',
            'com.samsung.android.sm.ui.battery.BatteryActivity'
          ),
          { action: 'android.intent.action.POWER_USAGE_SUMMARY' },
        ],
      },
    ],
  },
  huawei: {
    helpUrl: 'https://dontkillmyapp.com/huawei',
    steps: [
      {
        text: 'batteryStepHuaweiLaunch',
        intents: [
          component(
            'com.huawei.systemmanager',
            'com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity'
          ),
          component(
            'com.huawei.systemmanager',
            'com.huawei.systemmanager.appcontrol.activity.StartupAppControlActivity'
          ),
          component(
            'com.huawei.systemmanager',
            'com.huawei.systemmanager.optimize.process.ProtectActivity'
          ),
          APP_DETAILS,
        ],
      },
      IGNORE_OPTIMIZATIONS,
    ],
  },
  oppo: {
    helpUrl: 'https://dontkillmyapp.com/oppo',
    steps: [
      {
        text: 'batteryStepOppoAutostart',
        intents: [
          component(
            'com.coloros.safecenter',
            'com.coloros.safecenter.permission.startup.StartupAppListActivity'
          ),
          component(
            'com.coloros.safecenter',
            'com.coloros.safecenter.startupapp.StartupAppListActivity'
          ),
          component(
            'com.oppo.safe',
            'com.oppo.safe.permission.startup.StartupAppListActivity'
          ),
          component(
            'com.oneplus.security',
            'com.oneplus.security.chainlaunch.view.ChainLaunchAppListActivity'
          ),
          APP_DETAILS,
        ],
      },
      IGNORE_OPTIMIZATIONS,
      APP_BATTERY,
    ],
  },
  vivo: {
    helpUrl: 'https://dontkillmyapp.com/vivo',
    steps: [
      {
        text: 'batteryStepVivoBackground',
        intents: [
          component(
            'com.vivo.permissionmanager',
            'com.vivo.permissionmanager.activity.BgStartUpManagerActivity'
          ),
          component(
            'com.iqoo.secure',
            'com.iqoo.secure.ui.phoneoptimize.BgStartUpManager'
          ),
          APP_DETAILS,
        ],
      },
      IGNORE_OPTIMIZATIONS,
    ],
  },
  motorola: {
    helpUrl: 'https://dontkillmyapp.com/motorola',
    steps: [
      IGNORE_OPTIMIZATIONS,
      { text: 'batteryStepMotorola', intents: [APP_DETAILS] },
    ],
  },
  generic: {
    helpUrl: 'https://dontkillmyapp.com',
    steps: [IGNORE_OPTIMIZATIONS, APP_BATTERY],
  },
}

const BRAND_MATCHERS: readonly (readonly [BatteryBrand, readonly string[]])[] =
  [
    ['xiaomi', ['xiaomi', 'redmi', 'poco']],
    ['samsung', ['samsung']],
    ['huawei', ['huawei', 'honor']],
    ['oppo', ['oppo', 'realme', 'oneplus']],
    ['vivo', ['vivo', 'iqoo']],
    ['motorola', ['motorola', 'lenovo']],
  ]

export const batteryBrandOf = (manufacturer: string | null): BatteryBrand => {
  const name = manufacturer?.trim().toLowerCase() ?? ''
  return (
    BRAND_MATCHERS.find((entry) =>
      entry[1].some((alias) => name.includes(alias))
    )?.[0] ?? 'generic'
  )
}

export const batteryGuideFor = (
  manufacturer: string | null
): BrandBatteryGuide => {
  const brand = batteryBrandOf(manufacturer)
  return { brand, ...GUIDES[brand] }
}
