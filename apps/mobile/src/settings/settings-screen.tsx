import Constants from 'expo-constants'
import { router } from 'expo-router'
import { SymbolView } from 'expo-symbols'
import { type ReactNode, useState } from 'react'
import { Pressable, Switch, Text, View } from 'react-native'
import { Card, CardTitle } from '../components/ui/card'
import { ScreenTitle, ScrollScreen } from '../components/ui/screen'
import { Segmented } from '../components/ui/segmented'
import { SurfaceWash } from '../components/ui/surface-wash'
import { SymbolTile } from '../components/ui/symbol-tile'
import { font, radius, space } from '../components/ui/tokens'
import { UNIT_SYSTEMS } from '../i18n/format'
import { LANGUAGES, type Language, saveLanguage } from '../i18n/language'
import { language, strings } from '../i18n/strings'
import { BatteryGuide } from '../permissions/battery-guide-view'
import {
  saveThemePreference,
  savedThemePreference,
  THEME_PREFERENCES,
  type ThemePreference,
} from '../theme/preference'
import { createStyles, useColors } from '../theme/use-theme'
import { useKeepScreenOn, useSaveKeepScreenOn } from './keep-awake-queries'
import { setAutoRecord, setUnits, usePreferences } from './preferences'

export function SettingsScreen() {
  const styles = useStyles()
  const colors = useColors()
  const units = usePreferences((state) => state.units)
  const autoRecord = usePreferences((state) => state.autoRecord)
  const keepScreenOn = useKeepScreenOn()
  const { mutate: saveKeepScreenOn } = useSaveKeepScreenOn()
  const [theme, setTheme] = useState<ThemePreference>(savedThemePreference)
  const [chosenLanguage, setChosenLanguage] = useState<Language>(language)
  return (
    <ScrollScreen>
      <ScreenTitle>{strings.settings.title}</ScreenTitle>
      <Pressable
        accessibilityRole='button'
        accessibilityLabel={strings.account.settingsEntry}
        onPress={() => router.push('/account')}
        android_ripple={{ color: colors.pressed }}
        style={styles.account}
      >
        <SurfaceWash />
        <SymbolTile
          name={{ ios: 'person.crop.circle', android: 'person', web: 'person' }}
        />
        <View style={styles.accountText}>
          <Text style={styles.accountTitle}>{strings.account.title}</Text>
          <Text style={styles.hint}>{strings.account.settingsEntry}</Text>
        </View>
        <SymbolView
          name={{
            ios: 'chevron.right',
            android: 'chevron_right',
            web: 'chevron_right',
          }}
          size={18}
          tintColor={colors.primary}
        />
      </Pressable>
      <Card>
        <CardTitle>{strings.vehicle.vehicles.title}</CardTitle>
        <Pressable
          accessibilityRole='button'
          accessibilityLabel={strings.vehicle.vehicles.title}
          onPress={() => router.push('/(tabs)/bike')}
          style={styles.switchRow}
        >
          <Text style={styles.label}>{strings.vehicle.vehicles.title}</Text>
          <SymbolView
            name={{
              ios: 'chevron.right',
              android: 'chevron_right',
              web: 'chevron_right',
            }}
            size={16}
            tintColor={colors.mutedForeground}
          />
        </Pressable>
        <Text style={styles.hint}>{strings.vehicle.vehicles.hint}</Text>
      </Card>
      <Card>
        <CardTitle>{strings.settings.general}</CardTitle>
        <Setting label={strings.settings.language}>
          <Segmented
            options={LANGUAGES}
            value={chosenLanguage}
            labels={strings.settings.languages}
            onChange={(next) => {
              setChosenLanguage(next)
              void saveLanguage(next)
            }}
          />
          {chosenLanguage === language ? null : (
            <Text style={styles.hint}>{strings.settings.languageRestart}</Text>
          )}
        </Setting>
        <Setting label={strings.settings.theme}>
          <Segmented
            options={THEME_PREFERENCES}
            value={theme}
            labels={strings.settings.themes}
            onChange={(next) => {
              setTheme(next)
              void saveThemePreference(next)
            }}
          />
        </Setting>
        <Setting label={strings.settings.units}>
          <Segmented
            options={UNIT_SYSTEMS}
            value={units}
            labels={strings.settings.unitSystems}
            onChange={(next) => void setUnits(next)}
          />
        </Setting>
      </Card>
      <Card>
        <CardTitle>{strings.settings.recording}</CardTitle>
        <View style={styles.switchRow}>
          <Text style={styles.label}>{strings.settings.keepAwake}</Text>
          <Switch
            accessibilityLabel={strings.settings.keepAwake}
            value={keepScreenOn.data ?? false}
            disabled={keepScreenOn.isPending}
            onValueChange={(enabled) => saveKeepScreenOn(enabled)}
            trackColor={{ true: colors.primary, false: colors.muted }}
          />
        </View>
        <View style={styles.switchRow}>
          <Text style={styles.label}>{strings.settings.autoRecord}</Text>
          <Switch
            accessibilityLabel={strings.settings.autoRecord}
            value={autoRecord}
            onValueChange={(enabled) => void setAutoRecord(enabled)}
            trackColor={{ true: colors.primary, false: colors.muted }}
          />
        </View>
        <Pressable
          accessibilityRole='button'
          accessibilityLabel={strings.vehicle.reminders.title}
          onPress={() => router.push('/reminders')}
          style={styles.switchRow}
        >
          <Text style={styles.label}>{strings.vehicle.reminders.title}</Text>
          <SymbolView
            name={{
              ios: 'chevron.right',
              android: 'chevron_right',
              web: 'chevron_right',
            }}
            size={16}
            tintColor={colors.mutedForeground}
          />
        </Pressable>
      </Card>
      <BatteryGuide />
      <Card>
        <CardTitle>{strings.settings.about}</CardTitle>
        <View style={styles.switchRow}>
          <Text style={styles.label}>{strings.settings.version}</Text>
          <Text style={styles.value}>
            {Constants.expoConfig?.version ?? '—'}
          </Text>
        </View>
      </Card>
    </ScrollScreen>
  )
}

function Setting({ label, children }: { label: string; children: ReactNode }) {
  const styles = useStyles()
  return (
    <View style={styles.setting}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  account: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  accountText: { flex: 1, gap: space.xs },
  accountTitle: { ...font.heading, color: colors.foreground },
  setting: { gap: space.sm },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
  },
  label: { ...font.body, flex: 1, color: colors.foreground },
  value: { ...font.body, color: colors.mutedForeground },
  hint: { ...font.label, fontWeight: '400', color: colors.mutedForeground },
}))
