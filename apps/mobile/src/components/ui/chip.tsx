import type { SymbolViewProps } from 'expo-symbols'
import type { ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import { createStyles, useColors } from '../../theme/use-theme'
import { Icon } from './icon'
import { font, MIN_TOUCH, radius, space } from './tokens'

export function ChipGroup({ children }: { children: ReactNode }) {
  const styles = useStyles()
  return (
    <View accessibilityRole='radiogroup' style={styles.group}>
      {children}
    </View>
  )
}

export function Chip({
  label,
  icon,
  selected,
  onPress,
}: {
  label: string
  icon?: SymbolViewProps['name']
  selected: boolean
  onPress: () => void
}) {
  const styles = useStyles()
  const colors = useColors()
  const tint = selected ? colors.primary : colors.foreground
  return (
    <Pressable
      accessibilityRole='radio'
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[styles.chip, selected ? styles.selected : null]}
    >
      {icon ? <Icon name={icon} size={18} tintColor={tint} /> : null}
      <Text style={[styles.label, { color: tint }]}>{label}</Text>
    </Pressable>
  )
}

const useStyles = createStyles((colors) => ({
  group: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    minHeight: MIN_TOUCH,
    paddingHorizontal: space.md,
    borderRadius: radius.sm,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  selected: {
    backgroundColor: colors.primarySubtle,
    borderColor: colors.primary,
  },
  label: { ...font.label, fontSize: 15, lineHeight: 22 },
}))
