import Constants from 'expo-constants'
import { router } from 'expo-router'
import type { SymbolViewProps } from 'expo-symbols'
import { type ReactNode, useState } from 'react'
import {
  Alert,
  Linking,
  Platform,
  Pressable,
  Switch,
  Text,
  View,
} from 'react-native'
import { useSession } from '../auth/session'
import { Card, CardTitle } from '../components/ui/card'
import { Icon } from '../components/ui/icon'
import { ScrollScreen } from '../components/ui/screen'
import { Segmented } from '../components/ui/segmented'
import { SymbolTile } from '../components/ui/symbol-tile'
import { font, radius, space } from '../components/ui/tokens'
import { UNIT_SYSTEMS } from '../i18n/format'
import { LANGUAGES, type Language, saveLanguage } from '../i18n/language'
import { language, region, strings } from '../i18n/strings'
import { hasBackend } from '../lib/backend'
import { BatteryGuide } from '../permissions/battery-guide-view'
import { PICO_Y_PLACA_ICON } from '../pico-y-placa/icon'
import { useCitiesChosen } from '../pico-y-placa/settings'
import {
  saveThemePreference,
  savedThemePreference,
  THEME_PREFERENCES,
  type ThemePreference,
} from '../theme/preference'
import { createStyles, useColors } from '../theme/use-theme'
import { pinWidget } from '../widget/pin'
import { refreshWidget } from '../widget/refresh'
import { useKeepScreenOn, useSaveKeepScreenOn } from './keep-awake-queries'
import { setUnits, usePreferences } from './preferences'

export function SettingsScreen() {
  const styles = useStyles()
  const colors = useColors()
  const user = useSession((state) => state.user)
  const units = usePreferences((state) => state.units)
  const keepScreenOn = useKeepScreenOn()
  const citiesChosen = useCitiesChosen()
  const { mutate: saveKeepScreenOn } = useSaveKeepScreenOn()
  const [theme, setTheme] = useState<ThemePreference>(savedThemePreference)
  const [chosenLanguage, setChosenLanguage] = useState<Language>(language)
  return (
    <ScrollScreen>
      <Text accessibilityRole='header' style={styles.screenTitle}>
        {strings.settings.title}
      </Text>
      {hasBackend ? (
        <Pressable
          accessibilityRole='button'
          accessibilityLabel={strings.account.settingsEntry}
          onPress={() => router.push('/account')}
          android_ripple={{ color: colors.pressed }}
          style={styles.account}
        >
          <View style={styles.avatar}>
            <Text style={styles.avatarLetter}>
              {user?.name?.slice(0, 1).toUpperCase() ?? 'R'}
            </Text>
          </View>
          <View style={styles.accountText}>
            <Text style={styles.accountTitle}>
              {user?.name ?? strings.account.title}
            </Text>
            <Text style={styles.hint}>
              {user?.email ?? strings.account.settingsEntry}
            </Text>
          </View>
          <Icon
            name={{
              ios: 'chevron.right',
              android: 'chevron_right',
              web: 'chevron_right',
            }}
            size={18}
            tintColor={colors.mutedForeground}
          />
        </Pressable>
      ) : null}
      <LinkCard
        icon={{ ios: 'motorcycle', android: 'two_wheeler', web: 'two_wheeler' }}
        title={strings.vehicle.vehicles.title}
        hint={strings.vehicle.vehicles.hint}
        onPress={() => router.push('/(tabs)/bike')}
      />
      <LinkCard
        icon={{
          ios: 'bell.badge',
          android: 'notifications',
          web: 'notifications',
        }}
        title={strings.garage.reminders.title}
        hint={strings.garage.reminders.entryHint}
        onPress={() => router.push('/reminders')}
      />
      <LinkCard
        icon={{
          ios: 'externaldrive',
          android: 'save',
          web: 'save',
        }}
        title={strings.backup.title}
        hint={strings.backup.entryHint}
        onPress={() => router.push('/backup')}
      />
      <LinkCard
        icon={{
          ios: 'play.circle',
          android: 'motion_mode',
          web: 'motion_mode',
        }}
        title={strings.autoRide.title}
        hint={strings.autoRide.entryHint}
        onPress={() => router.push('/auto-ride')}
      />
      <LinkCard
        icon={{
          ios: 'exclamationmark.triangle',
          android: 'personal_injury',
          web: 'personal_injury',
        }}
        title={`${strings.crash.title} (${strings.crash.beta})`}
        hint={strings.crash.entryHint}
        onPress={() => router.push('/crash-detection')}
      />
      <LinkCard
        icon={{ ios: 'sos', android: 'sos', web: 'sos' }}
        title={strings.sos.title}
        hint={strings.sos.entryHint}
        onPress={() => router.push('/sos')}
      />
      {region === 'CO' || citiesChosen ? (
        <LinkCard
          icon={PICO_Y_PLACA_ICON}
          title={strings.picoYPlaca.title}
          hint={strings.picoYPlaca.entryHint}
          onPress={() => router.push('/pico-y-placa')}
        />
      ) : null}
      {Platform.OS === 'android' ? (
        <LinkCard
          icon={{ ios: 'map', android: 'map', web: 'map' }}
          title={strings.offlineMaps.title}
          hint={strings.offlineMaps.entryHint}
          onPress={() => router.push('/offline-maps')}
        />
      ) : null}
      <LinkCard
        icon={{ ios: 'square.grid.2x2', android: 'widgets', web: 'widgets' }}
        title={strings.widget.title}
        hint={strings.widget.entryHint}
        onPress={() => void addWidget()}
      />
      <Card>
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
        <Setting label={strings.settings.theme}>
          <Segmented
            options={THEME_PREFERENCES}
            value={theme}
            labels={strings.settings.themes}
            onChange={(next) => {
              setTheme(next)
              void saveThemePreference(next)
                .then(refreshWidget)
                .catch(() => undefined)
            }}
          />
        </Setting>
      </Card>
      <Card>
        <CardTitle>{strings.settings.recording}</CardTitle>
        <View style={styles.switchRow}>
          <Text style={styles.label}>{strings.settings.keepAwake}</Text>
          <Switch
            thumbColor={colors.switchThumb}
            accessibilityLabel={strings.settings.keepAwake}
            value={keepScreenOn.data ?? false}
            disabled={keepScreenOn.isPending}
            onValueChange={(enabled) => saveKeepScreenOn(enabled)}
            trackColor={{ true: colors.primary, false: colors.switchTrack }}
          />
        </View>
        <Pressable
          accessibilityRole='button'
          accessibilityLabel={strings.garage.reminders.title}
          onPress={() => router.push('/reminders')}
          style={styles.switchRow}
        >
          <Text style={styles.label}>{strings.garage.reminders.title}</Text>
          <Icon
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
      <Card>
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
      </Card>
      {Platform.OS === 'android' ? <BatteryGuide /> : null}
      <Card>
        <CardTitle>{strings.settings.about}</CardTitle>
        <View style={styles.switchRow}>
          <Text style={styles.label}>{strings.settings.version}</Text>
          <Text style={styles.value}>
            {Constants.expoConfig?.version ?? '—'}
          </Text>
        </View>
        <Pressable
          accessibilityRole='link'
          accessibilityLabel={strings.settings.privacy}
          onPress={() => void Linking.openURL(strings.settings.privacyUrl)}
          style={styles.switchRow}
        >
          <Text style={styles.label}>{strings.settings.privacy}</Text>
          <Icon
            name={{
              ios: 'arrow.up.right',
              android: 'open_in_new',
              web: 'open_in_new',
            }}
            size={16}
            tintColor={colors.mutedForeground}
          />
        </Pressable>
      </Card>
    </ScrollScreen>
  )
}

const addWidget = async () => {
  if (await pinWidget()) return
  Alert.alert(
    Platform.OS === 'ios'
      ? strings.widget.addByHandIos
      : strings.widget.addByHand
  )
}

function LinkCard({
  icon,
  title,
  hint,
  onPress,
}: {
  icon: SymbolViewProps['name']
  title: string
  hint: string
  onPress: () => void
}) {
  const styles = useStyles()
  const colors = useColors()
  return (
    <Pressable
      accessibilityRole='button'
      accessibilityLabel={title}
      onPress={onPress}
      android_ripple={{ color: colors.pressed }}
      style={styles.account}
    >
      <SymbolTile name={icon} />
      <View style={styles.accountText}>
        <Text style={styles.accountTitle}>{title}</Text>
        <Text style={styles.hint}>{hint}</Text>
      </View>
      <Icon
        name={{
          ios: 'chevron.right',
          android: 'chevron_right',
          web: 'chevron_right',
        }}
        size={18}
        tintColor={colors.mutedForeground}
      />
    </Pressable>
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
  screenTitle: {
    ...font.display,
    color: colors.foreground,
    textTransform: 'uppercase',
    marginVertical: space.sm,
  },
  account: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  accountText: { flex: 1, gap: space.xs },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    backgroundColor: colors.primarySubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: { ...font.heading, color: colors.primary },
  accountTitle: { ...font.body, fontWeight: '700', color: colors.foreground },
  setting: { gap: space.sm },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
  },
  label: { ...font.body, fontWeight: '600', flex: 1, color: colors.foreground },
  value: { ...font.body, color: colors.mutedForeground },
  hint: { ...font.label, fontWeight: '400', color: colors.mutedForeground },
}))
