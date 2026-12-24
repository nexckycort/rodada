import DateTimePicker, {
  DateTimePickerAndroid,
} from '@react-native-community/datetimepicker'
import { SymbolView } from 'expo-symbols'
import { Platform, Pressable, Text, View } from 'react-native'
import { locale, strings } from '../../i18n/strings'
import { createStyles, useColors } from '../../theme/use-theme'
import { font, MIN_TOUCH, radius, space } from './tokens'

const dateFormat = new Intl.DateTimeFormat(locale, {
  weekday: 'short',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

export function DateField({
  label,
  value,
  onChange,
  minimumDate,
  maximumDate,
}: {
  label: string
  value: Date | null
  onChange: (date: Date) => void
  minimumDate?: Date
  maximumDate?: Date
}) {
  const styles = useStyles()
  const colors = useColors()
  const limits = {
    ...(minimumDate ? { minimumDate } : {}),
    ...(maximumDate ? { maximumDate } : {}),
  }
  const text = value ? dateFormat.format(value) : strings.common.pickDate
  if (Platform.OS === 'ios' && value)
    return (
      <View style={styles.inline}>
        <Text style={styles.label}>{label}</Text>
        <DateTimePicker
          mode='date'
          display='compact'
          locale={locale}
          accentColor={colors.primary}
          value={value}
          onValueChange={(_, date) => onChange(date)}
          {...limits}
        />
      </View>
    )
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        accessibilityRole='button'
        accessibilityLabel={`${label}: ${text}`}
        android_ripple={{ color: colors.pressed }}
        onPress={() => {
          const initial = value ?? new Date()
          if (Platform.OS === 'ios') return onChange(initial)
          DateTimePickerAndroid.open({
            mode: 'date',
            value: initial,
            onValueChange: (_, date) => onChange(date),
            ...limits,
          })
        }}
        style={styles.box}
      >
        <Text style={value ? styles.value : styles.placeholder}>{text}</Text>
        <SymbolView
          name={{ ios: 'calendar', android: 'event', web: 'event' }}
          size={20}
          tintColor={colors.mutedForeground}
        />
      </Pressable>
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  field: { gap: space.xs },
  inline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: MIN_TOUCH,
  },
  label: { ...font.label, color: colors.mutedForeground },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: MIN_TOUCH + space.xs,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    overflow: 'hidden',
  },
  value: { ...font.body, color: colors.foreground },
  placeholder: { ...font.body, color: colors.mutedForeground },
}))
