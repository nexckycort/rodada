import type { ReactNode } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { createStyles } from '../../theme/use-theme'
import { font, space } from './tokens'

export function ScrollScreen({
  children,
  edges = 'all',
}: {
  children: ReactNode
  edges?: 'all' | 'bottom'
}) {
  const styles = useStyles()
  const insets = useSafeAreaInsets()
  return (
    <ScrollView
      style={styles.screen}
      keyboardShouldPersistTaps='handled'
      automaticallyAdjustKeyboardInsets
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: (edges === 'all' ? insets.top : 0) + space.lg,
          paddingBottom: insets.bottom + space.xxl,
        },
      ]}
    >
      {children}
    </ScrollView>
  )
}

export function ScreenTitle({ children }: { children: ReactNode }) {
  const styles = useStyles()
  return (
    <Text accessibilityRole='header' style={styles.title}>
      {children}
    </Text>
  )
}

export function CenteredMessage({
  title,
  body,
  children,
}: {
  title: string
  body?: string
  children?: ReactNode
}) {
  const styles = useStyles()
  return (
    <View style={styles.centered}>
      <Text style={styles.messageTitle}>{title}</Text>
      {body ? <Text style={styles.messageBody}>{body}</Text> : null}
      {children}
    </View>
  )
}

const useStyles = createStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { gap: space.lg, paddingHorizontal: space.xl },
  title: {
    ...font.display,
    color: colors.foreground,
    textTransform: 'uppercase',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.md,
    padding: space.xl,
  },
  messageTitle: {
    ...font.heading,
    color: colors.foreground,
    textAlign: 'center',
  },
  messageBody: {
    ...font.body,
    color: colors.mutedForeground,
    textAlign: 'center',
  },
}))
