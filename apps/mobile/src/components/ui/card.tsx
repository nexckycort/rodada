import type { ReactNode } from 'react'
import {
  type StyleProp,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native'
import { createStyles } from '../../theme/use-theme'
import { font, radius, space } from './tokens'

export function Card({
  children,
  style,
}: {
  children: ReactNode
  style?: StyleProp<ViewStyle>
}) {
  const styles = useStyles()
  return <View style={[styles.card, style]}>{children}</View>
}

export function CardTitle({ children }: { children: ReactNode }) {
  const styles = useStyles()
  return (
    <Text accessibilityRole='header' style={styles.title}>
      {children}
    </Text>
  )
}

const useStyles = createStyles((colors) => ({
  card: {
    gap: space.md,
    padding: space.lg,
    overflow: 'hidden',
    borderRadius: radius.lg,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  title: { ...font.heading, color: colors.foreground },
}))
