import { Switch, Text, View } from 'react-native'
import { Card } from '../components/ui/card'
import { ScreenTitle, ScrollScreen } from '../components/ui/screen'
import { font, space } from '../components/ui/tokens'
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
}[] = [
  {
    key: 'soat',
    title: strings.vehicle.reminders.soat.title,
    subtitle: strings.vehicle.reminders.soat.subtitle,
  },
  {
    key: 'inspection',
    title: strings.vehicle.reminders.inspection.title,
    subtitle: strings.vehicle.reminders.inspection.subtitle,
  },
  {
    key: 'vehicleTax',
    title: strings.vehicle.reminders.vehicleTax.title,
    subtitle: strings.vehicle.reminders.vehicleTax.subtitle,
  },
  {
    key: 'oil',
    title: strings.vehicle.reminders.oil.title,
    subtitle: strings.vehicle.reminders.oil.subtitle,
  },
  {
    key: 'generalInspection',
    title: strings.vehicle.reminders.generalInspection.title,
    subtitle: strings.vehicle.reminders.generalInspection.subtitle,
  },
  {
    key: 'tires',
    title: strings.vehicle.reminders.tires.title,
    subtitle: strings.vehicle.reminders.tires.subtitle,
  },
  {
    key: 'battery',
    title: strings.vehicle.reminders.battery.title,
    subtitle: strings.vehicle.reminders.battery.subtitle,
  },
]

export function RemindersScreen() {
  const styles = useStyles()
  const colors = useColors()
  const reminders = usePreferences((state) => state.reminders)
  return (
    <ScrollScreen>
      <ScreenTitle>{strings.vehicle.reminders.title}</ScreenTitle>
      <Text style={styles.hint}>{strings.vehicle.reminders.hint}</Text>
      <Card>
        {REMINDER_ROWS.map((row) => (
          <View key={row.key} style={styles.row}>
            <View style={styles.text}>
              <Text style={styles.title}>{row.title}</Text>
              <Text style={styles.subtitle}>{row.subtitle}</Text>
            </View>
            <Switch
              accessibilityLabel={`${row.title}: ${row.subtitle}`}
              value={reminders[row.key]}
              onValueChange={(enabled) => void setReminder(row.key, enabled)}
              trackColor={{ true: colors.primary, false: colors.muted }}
            />
          </View>
        ))}
      </Card>
    </ScrollScreen>
  )
}

const useStyles = createStyles((colors) => ({
  hint: { ...font.label, color: colors.mutedForeground },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
    minHeight: 52,
  },
  text: { flex: 1, gap: 2 },
  title: { ...font.body, color: colors.foreground },
  subtitle: { ...font.label, color: colors.mutedForeground },
}))
