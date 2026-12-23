import { SymbolView, type SymbolViewProps } from 'expo-symbols'
import { Switch, Text, View } from 'react-native'
import { Card } from '../components/ui/card'
import { ScrollScreen } from '../components/ui/screen'
import { font, radius, space } from '../components/ui/tokens'
import { strings } from '../i18n/strings'
import {
  setReminder,
  usePreferences,
  type ReminderKey,
} from '../settings/preferences'
import { createStyles, useColors } from '../theme/use-theme'

const REMINDER_ROWS: readonly {
  readonly key: ReminderKey
  readonly title: string
  readonly subtitle: string
  readonly icon: SymbolViewProps['name']
}[] = [
  {
    key: 'soat',
    icon: {
      ios: 'checkmark.shield',
      android: 'verified_user',
      web: 'verified_user',
    },
    title: strings.vehicle.reminders.soat.title,
    subtitle: strings.vehicle.reminders.soat.subtitle,
  },
  {
    key: 'inspection',
    icon: { ios: 'wrench.and.screwdriver', android: 'build', web: 'build' },
    title: strings.vehicle.reminders.inspection.title,
    subtitle: strings.vehicle.reminders.inspection.subtitle,
  },
  {
    key: 'vehicleTax',
    icon: { ios: 'doc.text', android: 'description', web: 'description' },
    title: strings.vehicle.reminders.vehicleTax.title,
    subtitle: strings.vehicle.reminders.vehicleTax.subtitle,
  },
  {
    key: 'oil',
    icon: { ios: 'drop', android: 'water_drop', web: 'water_drop' },
    title: strings.vehicle.reminders.oil.title,
    subtitle: strings.vehicle.reminders.oil.subtitle,
  },
  {
    key: 'generalInspection',
    icon: {
      ios: 'wrench.and.screwdriver',
      android: 'construction',
      web: 'construction',
    },
    title: strings.vehicle.reminders.generalInspection.title,
    subtitle: strings.vehicle.reminders.generalInspection.subtitle,
  },
  {
    key: 'tires',
    icon: { ios: 'circle', android: 'trip_origin', web: 'trip_origin' },
    title: strings.vehicle.reminders.tires.title,
    subtitle: strings.vehicle.reminders.tires.subtitle,
  },
  {
    key: 'battery',
    icon: { ios: 'battery.100', android: 'battery_full', web: 'battery_full' },
    title: strings.vehicle.reminders.battery.title,
    subtitle: strings.vehicle.reminders.battery.subtitle,
  },
]

export function RemindersScreen() {
  const styles = useStyles()
  const colors = useColors()
  const reminders = usePreferences((state) => state.reminders)
  return (
    <ScrollScreen edges='bottom'>
      <Card style={styles.card}>
        {REMINDER_ROWS.map((row) => (
          <View key={row.key} style={styles.row}>
            <View style={styles.iconTile}>
              <SymbolView
                name={row.icon}
                size={24}
                tintColor={colors.foreground}
              />
            </View>
            <View style={styles.text}>
              <Text style={styles.title}>{row.title}</Text>
              <Text style={styles.subtitle}>{row.subtitle}</Text>
            </View>
            <Switch
              thumbColor={colors.switchThumb}
              accessibilityLabel={`${row.title}: ${row.subtitle}`}
              value={reminders[row.key]}
              onValueChange={(enabled) => void setReminder(row.key, enabled)}
              trackColor={{ true: colors.primary, false: colors.switchTrack }}
            />
          </View>
        ))}
      </Card>
      <Text style={styles.hint}>{strings.vehicle.reminders.hint}</Text>
    </ScrollScreen>
  )
}

const useStyles = createStyles((colors) => ({
  card: { padding: 0, gap: 0 },
  iconTile: {
    width: 42,
    height: 42,
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    backgroundColor: colors.primarySubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: { ...font.label, color: colors.mutedForeground },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
    minHeight: 74,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  text: { flex: 1, gap: 2 },
  title: { ...font.body, fontWeight: '700', color: colors.foreground },
  subtitle: {
    ...font.label,
    fontWeight: '400',
    fontSize: 12,
    color: colors.mutedForeground,
  },
}))
