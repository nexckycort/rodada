import { Switch, Text, View } from 'react-native'
import { createStyles, useColors } from '../../theme/use-theme'
import { font, MIN_TOUCH, space } from './tokens'

export function SwitchRow({
  label,
  hint,
  value,
  onChange,
}: {
  label: string
  hint?: string
  value: boolean
  onChange: (value: boolean) => void
}) {
  const styles = useStyles()
  const colors = useColors()
  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <Text style={styles.label}>{label}</Text>
        {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        thumbColor={colors.switchThumb}
        trackColor={{ true: colors.primary, false: colors.switchTrack }}
      />
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: MIN_TOUCH,
  },
  text: { flex: 1, gap: 2 },
  label: { ...font.body, color: colors.foreground },
  hint: { ...font.label, fontWeight: '500', color: colors.mutedForeground },
}))
