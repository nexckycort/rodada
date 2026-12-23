import { Pressable, Text, View } from 'react-native'
import { createStyles } from '../../theme/use-theme'
import { font, MIN_TOUCH, radius, space } from './tokens'

export function Segmented<T extends string>({
  options,
  value,
  labels,
  onChange,
}: {
  options: readonly T[]
  value: T
  labels: Record<T, string>
  onChange: (value: T) => void
}) {
  const styles = useStyles()
  return (
    <View accessibilityRole='radiogroup' style={styles.track}>
      {options.map((option) => (
        <Pressable
          key={option}
          accessibilityRole='radio'
          accessibilityState={{ checked: option === value }}
          onPress={() => onChange(option)}
          style={[styles.option, option === value ? styles.selected : null]}
        >
          <Text
            numberOfLines={1}
            style={[
              styles.label,
              option === value ? styles.selectedLabel : null,
            ]}
          >
            {labels[option]}
          </Text>
        </Pressable>
      ))}
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  track: {
    flexDirection: 'row',
    padding: 3,
    gap: 3,
    borderRadius: radius.full,
    borderCurve: 'continuous',
    backgroundColor: colors.muted,
  },
  option: {
    flex: 1,
    minHeight: MIN_TOUCH,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.sm,
    borderRadius: radius.full,
    borderCurve: 'continuous',
  },
  selected: { backgroundColor: colors.primary },
  label: { ...font.label, fontSize: 13, color: colors.mutedForeground },
  selectedLabel: { color: colors.primaryForeground },
}))
