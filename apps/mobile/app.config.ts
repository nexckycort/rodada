import type { ExpoConfig } from 'expo/config'
import { themes } from '../../packages/theme/src/index.ts'

const EAS_PROJECT_ID = 'fd7058b0-e568-471a-80cb-fdd927167e6e'

const LOCATION_PERMISSION =
  'Rodada usa tu ubicación para grabar el recorrido de tu rodada, también con la pantalla apagada.'

const config: ExpoConfig = {
  name: 'Rodada',
  slug: 'rodada',
  owner: 'nexckycort',
  version: '1.0.0',
  orientation: 'portrait',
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
    },
  },
  android: {
    package: 'cc.evuo.rodada',
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      monochromeImage: './assets/adaptive-icon-monochrome.png',
      backgroundColor: themes.dark.primary,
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
    'expo-router',
    'expo-sqlite',
    'expo-secure-store',
    '@maplibre/maplibre-react-native',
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
