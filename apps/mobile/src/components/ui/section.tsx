import type { ReactNode } from 'react'
import { Pressable, Text, View } from 'react-native'
import { createStyles } from '../../theme/use-theme'
import { font, MIN_TOUCH, space } from './tokens'

export function Section({ children }: { children: ReactNode }) {
  const styles = useStyles()
  return <View style={styles.section}>{children}</View>
}

export function SectionHeader({
  title,
  children,
}: {
  title: string
  children?: ReactNode
}) {
  const styles = useStyles()
  return (
    <View style={styles.header}>
      <Text accessibilityRole='header' style={styles.title}>
        {title}
      </Text>
      {children}
    </View>
  )
}

export function SectionAction({
  label,
  onPress,
}: {
  label: string
  onPress: () => void
}) {
  const styles = useStyles()
  return (
    <Pressable
      accessibilityRole='button'
      hitSlop={8}
      onPress={onPress}
      style={styles.action}
    >
      <Text style={styles.actionLabel}>{label}</Text>
    </Pressable>
  )
}

const useStyles = createStyles((colors) => ({
  section: { gap: space.sm },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
    minHeight: MIN_TOUCH - space.sm,
  },
  title: { ...font.heading, color: colors.foreground, flexShrink: 1 },
  action: { minHeight: MIN_TOUCH - space.sm, justifyContent: 'center' },
  actionLabel: { ...font.label, fontSize: 14, color: colors.primary },
}))
