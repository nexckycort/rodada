import type { ReactNode } from 'react'
import {
  type StyleProp,
  Text,
  TextInput,
  type TextInputProps,
  View,
  type ViewStyle,
} from 'react-native'
import { createStyles, useColors } from '../../theme/use-theme'
import { font, MIN_TOUCH, radius, space } from './tokens'

export function TextField({
  label,
  suffix,
  containerStyle,
  ...props
}: TextInputProps & {
  label: string
  suffix?: string
  containerStyle?: StyleProp<ViewStyle>
}) {
  const styles = useStyles()
  const colors = useColors()
  return (
    <View style={[styles.field, containerStyle]}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.box}>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.mutedForeground}
          selectionColor={colors.primary}
          style={[styles.input, props.multiline ? styles.multiline : null]}
          {...props}
        />
        {suffix ? <Text style={styles.suffix}>{suffix}</Text> : null}
      </View>
    </View>
  )
}

export function FieldRow({ children }: { children: ReactNode }) {
  const styles = useStyles()
  return <View style={styles.row}>{children}</View>
}

const useStyles = createStyles((colors) => ({
  row: { flexDirection: 'row', gap: space.md },
  field: { gap: space.xs },
  label: { ...font.label, color: colors.mutedForeground },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: MIN_TOUCH + space.xs,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  input: {
    ...font.body,
    flex: 1,
    color: colors.foreground,
    paddingVertical: space.sm,
  },
  multiline: { minHeight: 88, textAlignVertical: 'top' },
  suffix: { ...font.label, color: colors.mutedForeground },
}))
