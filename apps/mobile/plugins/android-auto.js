const {
  AndroidConfig,
  withAndroidManifest,
  withSettingsGradle,
} = require('expo/config-plugins')

const MODULE = 'car-screen'

const AUTOLINKING = 'expoAutolinking.useExpoModules()'

const NAVIGATE = 'androidx.car.app.action.NAVIGATE'

/** @type {import('expo/config-plugins').ConfigPlugin<{ enabled: boolean }>} */
module.exports = (config, { enabled }) =>
  enabled ? withNavigationRequests(config) : withoutCarModule(config)

/** @type {import('expo/config-plugins').ConfigPlugin} */
const withoutCarModule = (config) =>
  withSettingsGradle(config, (mod) => {
    const exclude = `expoAutolinking.exclude = ['${MODULE}']`
    if (mod.modResults.contents.includes(exclude)) return mod
    if (!mod.modResults.contents.includes(AUTOLINKING))
      throw new Error(`android-auto: settings.gradle has no ${AUTOLINKING}`)
    mod.modResults.contents = mod.modResults.contents.replace(
      AUTOLINKING,
      `${exclude}\n${AUTOLINKING}`
    )
    return mod
  })

/** @type {import('expo/config-plugins').ConfigPlugin} */
const withNavigationRequests = (config) =>
  withAndroidManifest(config, (mod) => {
    const activity = AndroidConfig.Manifest.getMainActivityOrThrow(
      mod.modResults
    )
    const filters = activity['intent-filter'] ?? []
    const handled = filters.some((filter) =>
      filter.action?.some((action) => action.$['android:name'] === NAVIGATE)
    )
    if (handled) return mod
    activity['intent-filter'] = [
      ...filters,
      {
        action: [{ $: { 'android:name': NAVIGATE } }],
        category: [
          { $: { 'android:name': 'android.intent.category.DEFAULT' } },
        ],
        data: [{ $: { 'android:scheme': 'geo' } }],
      },
    ]
    return mod
  })
