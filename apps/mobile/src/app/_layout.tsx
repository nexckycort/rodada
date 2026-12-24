import { themes } from '@rodada/theme'
import { QueryClientProvider } from '@tanstack/react-query'
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router'
import * as SystemUI from 'expo-system-ui'
import { useEffect } from 'react'
import { StatusBar, StyleSheet, useColorScheme } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SessionBridge } from '../auth/session-bridge'
import { queryClient } from '../components/query-client'
import { font } from '../components/ui/tokens'
import { CrashBridge } from '../crash/crash-bridge'
import { strings } from '../i18n/strings'
import { hasBackend } from '../lib/backend'
import { RulesBridge } from '../pico-y-placa/rules-bridge'
import { recoverActiveRide } from '../recording/recorder'
import { ReminderBridge } from '../reminders/reminder-bridge'
import { SyncTrigger } from '../sync/sync-trigger'
import { applyThemePreference, savedThemePreference } from '../theme/preference'
import { ThemeScope } from '../theme/theme-scope'

applyThemePreference(savedThemePreference())

const navigationThemes = {
  light: {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      background: themes.light.background,
      card: themes.light.card,
      text: themes.light.foreground,
      border: themes.light.border,
      primary: themes.light.primary,
    },
  },
  dark: {
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      background: themes.dark.background,
      card: themes.dark.card,
      text: themes.dark.foreground,
      border: themes.dark.border,
      primary: themes.dark.primary,
    },
  },
}

export const unstable_settings = { initialRouteName: '(tabs)' }

export default function RootLayout() {
  const name = useColorScheme() === 'light' ? 'light' : 'dark'
  const background = themes[name].background
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(background)
  }, [background])
  useEffect(() => {
    void recoverActiveRide()
  }, [])
  const sheet = {
    presentation: 'formSheet',
    sheetAllowedDetents: 'fitToContents',
    sheetGrabberVisible: true,
    headerShown: false,
    contentStyle: { backgroundColor: background },
  } as const
  return (
    <GestureHandlerRootView style={styles.root}>
      <QueryClientProvider client={queryClient}>
        <ReminderBridge />
        {hasBackend ? <SessionBridge /> : null}
        {hasBackend ? <SyncTrigger /> : null}
        {hasBackend ? <RulesBridge /> : null}
        <ThemeScope name={name}>
          <ThemeProvider value={navigationThemes[name]}>
            <StatusBar
              barStyle={name === 'light' ? 'dark-content' : 'light-content'}
            />
            <Stack
              screenOptions={{
                orientation: 'portrait_up',
                headerBackButtonDisplayMode: 'minimal',
                headerShadowVisible: false,
                headerTitleStyle: HEADER_TITLE,
                headerStyle: { backgroundColor: background },
                contentStyle: { backgroundColor: background },
              }}
            >
              <Stack.Screen name='(tabs)' options={{ headerShown: false }} />
              <Stack.Screen
                name='record'
                options={{
                  title: strings.home.actions.ride,
                  orientation: 'default',
                }}
              />
              <Stack.Screen
                name='backup'
                options={{ title: strings.backup.title }}
              />
              <Stack.Screen
                name='pico-y-placa'
                options={{ title: strings.picoYPlaca.title }}
              />
              <Stack.Screen
                name='auto-ride'
                options={{ title: strings.autoRide.title }}
              />
              <Stack.Screen
                name='crash-detection'
                options={{ title: strings.crash.title }}
              />
              <Stack.Screen name='crash' options={ALARM_SCREEN} />
              <Stack.Screen name='sos' options={{ title: strings.sos.title }} />
              <Stack.Screen
                name='offline-maps'
                options={{ title: strings.offlineMaps.title }}
              />
              <Stack.Screen
                name='garage/service'
                options={{ title: strings.garage.care.addService }}
              />
              <Stack.Screen
                name='garage/fuel'
                options={{ title: strings.garage.fuel.add }}
              />
              <Stack.Screen
                name='garage/expense'
                options={{ title: strings.garage.costs.add }}
              />
              <Stack.Screen
                name='garage/document'
                options={{ title: strings.garage.documents.add }}
              />
              <Stack.Screen
                name='garage/plan'
                options={{ title: strings.garage.care.planTitle }}
              />
              <Stack.Screen
                name='garage/odometer'
                options={{ title: strings.garage.odometerTitle }}
              />
              <Stack.Screen
                name='reminders'
                options={{ title: strings.garage.reminders.title }}
              />
              <Stack.Screen
                name='routes'
                options={{ title: strings.routes.title }}
              />
              <Stack.Screen
                name='route/[id]/index'
                options={{ title: strings.routes.untitled }}
              />
              <Stack.Screen name='route/[id]/rename' options={sheet} />
              <Stack.Screen
                name='ride/[id]/index'
                options={{ title: strings.rides.summary.untitled }}
              />
              <Stack.Screen
                name='ride/[id]/stop/[stopId]'
                options={{ title: strings.stops.editTitle }}
              />
              <Stack.Screen name='ride/[id]/rename' options={sheet} />
              <Stack.Screen
                name='ride/[id]/stop/[stopId]/photos'
                options={{ title: strings.stops.photos }}
              />
              <Stack.Screen
                name='ride/[id]/replay'
                options={{ title: strings.replay.title }}
              />
              <Stack.Screen
                name='ride/[id]/share'
                options={{ title: strings.rides.share.title }}
              />
              <Stack.Screen
                name='bike/[id]'
                options={{ title: strings.bike.edit }}
              />
              <Stack.Protected guard={hasBackend}>
                <Stack.Screen
                  name='group/index'
                  options={{ title: strings.groups.title }}
                />
                <Stack.Screen
                  name='group/new'
                  options={{ title: strings.groups.form.title }}
                />
                <Stack.Screen
                  name='group/[code]'
                  options={{ title: strings.groups.join.title }}
                />
                <Stack.Screen
                  name='plan'
                  options={{ title: strings.plan.title }}
                />
                <Stack.Screen
                  name='account/index'
                  options={{ title: strings.account.title }}
                />
                <Stack.Screen
                  name='account/sign-in'
                  options={{ title: strings.account.signIn }}
                />
                <Stack.Screen
                  name='account/sign-up'
                  options={{ title: strings.account.signUp }}
                />
                <Stack.Screen
                  name='account/forgot'
                  options={{ title: strings.account.forgotPassword }}
                />
                <Stack.Screen
                  name='account/delete'
                  options={{ title: strings.account.deleteAccount }}
                />
              </Stack.Protected>
            </Stack>
          </ThemeProvider>
        </ThemeScope>
        <CrashBridge />
      </QueryClientProvider>
    </GestureHandlerRootView>
  )
}

const ALARM_SCREEN = {
  headerShown: false,
  gestureEnabled: false,
  orientation: 'default',
  presentation: 'fullScreenModal',
} as const

const HEADER_TITLE = {
  fontFamily: font.heading.fontFamily,
  fontWeight: font.heading.fontWeight,
}

const styles = StyleSheet.create({ root: { flex: 1 } })
