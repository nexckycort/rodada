import type { ExpoConfig } from 'expo/config'
import { themes } from '../../packages/theme/src/index.ts'

const EAS_PROJECT_ID = 'fd7058b0-e568-471a-80cb-fdd927167e6e'

const LOCATION_PERMISSION =
  'Rodada usa tu ubicación para grabar el recorrido de tu rodada, también con la pantalla apagada. Si activas el inicio automático, también la usa para notar que saliste.'

const ANDROID_AUTO = process.env.RODADA_ANDROID_AUTO === '1'

const WIDGET_REFRESH_MS = 6 * 60 * 60 * 1000

const MANROPE = [
  { path: './assets/fonts/Manrope-Regular.ttf', weight: 400 },
  { path: './assets/fonts/Manrope-Medium.ttf', weight: 500 },
  { path: './assets/fonts/Manrope-SemiBold.ttf', weight: 600 },
  { path: './assets/fonts/Manrope-Bold.ttf', weight: 700 },
  { path: './assets/fonts/Manrope-ExtraBold.ttf', weight: 800 },
]

const config: ExpoConfig = {
  name: 'Rodada',
  slug: 'rodada',
  owner: 'nexckycort',
  version: '1.1.0',
  orientation: 'default',
  scheme: 'rodada',
  userInterfaceStyle: 'automatic',
  runtimeVersion: { policy: 'fingerprint' },
  updates: { url: `https://u.expo.dev/${EAS_PROJECT_ID}` },
  icon: './assets/icon.png',
  ios: {
    bundleIdentifier: 'cc.evuo.rodada',
    supportsTablet: false,
    config: { usesNonExemptEncryption: false },
    infoPlist: {
      UIBackgroundModes: ['location'],
      NSPhotoLibraryAddUsageDescription:
        'Rodada guarda en tus fotos el video o la imagen de tu rodada cuando tú lo pides.',
    },
  },
  android: {
    package: 'cc.evuo.rodada',
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      monochromeImage: './assets/adaptive-icon-monochrome.png',
      backgroundColor: themes.dark.background,
    },
    permissions: [
      'android.permission.ACCESS_FINE_LOCATION',
      'android.permission.ACCESS_COARSE_LOCATION',
      'android.permission.ACCESS_BACKGROUND_LOCATION',
      'android.permission.FOREGROUND_SERVICE',
      'android.permission.FOREGROUND_SERVICE_LOCATION',
      'android.permission.POST_NOTIFICATIONS',
      'android.permission.WAKE_LOCK',
      'android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
    ],
    blockedPermissions: ['android.permission.SYSTEM_ALERT_WINDOW'],
  },
  plugins: [
    ['expo-router', { sitemap: false }],
    [
      'expo-font',
      {
        fonts: ['./assets/fonts/BarlowCondensed-ExtraBoldItalic.ttf'],
        ios: {
          fonts: MANROPE.map((font) => font.path),
        },
        android: {
          fonts: [{ fontFamily: 'Manrope', fontDefinitions: MANROPE }],
        },
      },
    ],
    'expo-sqlite',
    'expo-secure-store',
    '@react-native-community/datetimepicker',
    [
      'expo-notifications',
      {
        icon: './assets/adaptive-icon-monochrome.png',
        color: themes.light.primary,
      },
    ],
    [
      'react-native-android-widget',
      {
        fonts: [
          './assets/fonts/Manrope-SemiBold.ttf',
          './assets/fonts/Manrope-Bold.ttf',
        ],
        widgets: [
          {
            name: 'Moto',
            label: 'Mi moto',
            description: 'Lo que le toca a tu moto y un botón para rodar',
            previewImage: './assets/widget-preview.png',
            minWidth: '250dp',
            minHeight: '110dp',
            targetCellWidth: 4,
            targetCellHeight: 2,
            resizeMode: 'horizontal|vertical',
            updatePeriodMillis: WIDGET_REFRESH_MS,
          },
        ],
      },
    ],
    [
      'expo-widgets',
      {
        bundleIdentifier: 'cc.evuo.rodada.widgets',
        groupIdentifier: 'group.cc.evuo.rodada',
        widgets: [
          {
            name: 'Moto',
            displayName: 'Mi moto',
            description: 'Lo que le toca a tu moto y un botón para rodar',
            ios: {
              supportedFamilies: [
                'systemSmall',
                'systemMedium',
                'accessoryRectangular',
                'accessoryInline',
              ],
            },
          },
        ],
      },
    ],
    '@maplibre/maplibre-react-native',
    ['./plugins/android-auto.js', { enabled: ANDROID_AUTO }],
    'expo-maps',
    [
      'expo-location',
      {
        locationAlwaysAndWhenInUsePermission: LOCATION_PERMISSION,
        locationAlwaysPermission: LOCATION_PERMISSION,
        locationWhenInUsePermission: LOCATION_PERMISSION,
        motionUsagePermission: false,
        isIosBackgroundLocationEnabled: true,
        isAndroidBackgroundLocationEnabled: true,
        isAndroidForegroundServiceEnabled: true,
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission:
          'Rodada usa tus fotos para que agregues imágenes a las paradas de tu rodada.',
        cameraPermission:
          'Rodada usa la cámara para tomar fotos de las paradas de tu rodada.',
        microphonePermission: false,
      },
    ],
    [
      'expo-localization',
      { supportedLocales: { ios: ['es', 'en'], android: ['es', 'en'] } },
    ],
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 160,
        backgroundColor: themes.light.background,
        dark: {
          image: './assets/splash-icon.png',
          backgroundColor: themes.dark.background,
        },
      },
    ],
    [
      'expo-build-properties',
      {
        android: {
          minSdkVersion: 26,
          buildArchs: ['armeabi-v7a', 'arm64-v8a'],
        },
      },
    ],
  ],
  extra: { eas: { projectId: EAS_PROJECT_ID } },
  experiments: { reactCompiler: true, typedRoutes: true },
}

export default config
